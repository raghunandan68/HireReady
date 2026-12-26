-- FIX: "Database error saving new user" on manual Create Account & Send Code
-- ---------------------------------------------------------------------------
-- Run this ONCE, all at once, in the Supabase SQL Editor
-- (Dashboard -> SQL Editor -> New query -> Run). Non-destructive.
--
-- Root cause: a leftover trigger on auth.users inserts a row into
-- public.pusers (id, email, full_name) on supabase.auth.signUp(), but
-- provides no `password` while pusers.password is NOT NULL, so Postgres
-- raises 23502 and Supabase Auth reports "Database error saving new user".
-- Google works because the backend inserts the pusers row directly.
-- The trigger is redundant: /api/auth/supabase-sync already mirrors the
-- verified user into pusers (by email) after OTP verification.
--
-- NOTE on v2: v1 used pg_get_functiondef() inside a PL/pgSQL FOR loop,
-- which fails with: 42809: "array_agg" is an aggregate function.
-- This version matches on pg_proc.prosrc (the raw function body text)
-- instead, which needs no aggregate functions and runs in one go.

-- 1. Drop every non-internal trigger on auth.users whose function
--    writes to pusers (name-agnostic).
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT t.tgname AS trigger_name
        FROM pg_trigger t
        JOIN pg_class c ON c.oid = t.tgrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        JOIN pg_proc p ON p.oid = t.tgfoid
        WHERE n.nspname = 'auth'
          AND c.relname = 'users'
          AND NOT t.tgisinternal
          AND p.prosrc ILIKE '%pusers%'
    LOOP
        BEGIN
            EXECUTE format('DROP TRIGGER IF EXISTS %I ON auth.users', r.trigger_name);
            RAISE NOTICE 'Dropped broken trigger % on auth.users', r.trigger_name;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not drop trigger %: %', r.trigger_name, SQLERRM;
        END;
    END LOOP;
END $$;

-- 2. Safety net: Supabase-synced / Google users have no usable password,
--    so the column must not be NOT NULL.
ALTER TABLE public.pusers ALTER COLUMN password DROP NOT NULL;

-- 3. Optional tidy-up: drop the orphaned trigger function(s) that
--    inserted into pusers (trigger functions take no arguments).
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT p.proname AS func_name
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.prorettype = 'trigger'::regtype::oid
          AND p.prosrc ILIKE '%insert into%pusers%'
    LOOP
        BEGIN
            EXECUTE format('DROP FUNCTION IF EXISTS public.%I() CASCADE', r.func_name);
            RAISE NOTICE 'Dropped orphaned function public.%()', r.func_name;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not drop function %: % (harmless orphan, ignore)', r.func_name, SQLERRM;
        END;
    END LOOP;
END $$;

-- After running: retry "Create Account & Send Code" in the app.
