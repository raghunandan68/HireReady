-- Run this updated script in the Supabase SQL Editor to create the custom tables

-- IMPORTANT: drop any leftover auth.users trigger that inserts into pusers.
-- Such a trigger breaks supabase.auth.signUp() with "Database error saving
-- new user" (it inserts no password into the NOT NULL column below).
-- The backend's /api/auth/supabase-sync mirrors users into pusers instead.
-- (For an existing database you only need supabase_fix_signup_trigger.sql
-- from this repo -- this full schema script drops and recreates the tables.)
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN
        SELECT t.tgname AS trigger_name
        FROM pg_trigger t
        JOIN pg_class c ON c.oid = t.tgrelid
        JOIN pg_namespace n ON n.oid = c.relnamespace
        JOIN pg_proc p ON p.oid = t.tgfoid
        WHERE n.nspname = 'auth' AND c.relname = 'users' AND NOT t.tgisinternal
          AND p.prosrc ILIKE '%pusers%'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON auth.users', r.trigger_name);
    END LOOP;
END $$;

DROP TABLE IF EXISTS interview_history CASCADE;
DROP TABLE IF EXISTS pusers CASCADE;

-- 1. Create the custom 'pusers' table (Bypassing built-in auth completely)
CREATE TABLE IF NOT EXISTS pusers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    -- Nullable: Supabase Auth / Google-synced users have no usable password
    -- (backend writes an unusable random hash for them). NOT NULL here is
    -- what turned a stray auth trigger insert into "Database error saving
    -- new user" and blocked all manual email signups.
    password VARCHAR(255),
    full_name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Update the 'interview_history' table to map to the new pusers table
CREATE TABLE IF NOT EXISTS interview_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES pusers(id) ON DELETE CASCADE,
    role VARCHAR(255) NOT NULL,
    round_type VARCHAR(255) NOT NULL,
    question TEXT NOT NULL,
    user_answer TEXT NOT NULL,
    feedback_report TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Note: We removed the trigger, the RLS policies, and the auth.users dependencies completely!
-- This means NO MORE RATE LIMITS. Everything is fully controlled by your python code now.
