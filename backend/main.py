import os
import base64
import secrets
import bcrypt
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from utils.supabase_client import get_supabase
from utils.grok_api import call_grok_api
from utils.piston_api import _exec_sql
from e2b_code_interpreter import Sandbox

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'), override=True)

app = FastAPI(title="AI Interview Coach API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class LoginRequest(BaseModel):
    email: str
    password: str
 
class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str

class GenerateQuestionRequest(BaseModel):
    role: str
    round_type: str
    difficulty: str
    category: str

class ExecuteCodeRequest(BaseModel):
    language: str
    code: str
    files: dict[str, str] | None = None

class TranscriptEntry(BaseModel):
    question: str
    answer: str

class GenerateFeedbackRequest(BaseModel):
    transcript: list[TranscriptEntry]
    round: str
    role: str
    user_id: str

class ChatRequest(BaseModel):
    messages: list[dict]

class SupabaseSyncRequest(BaseModel):
    access_token: str


def user_to_dict(row):
    return {
        "id": row.get("id"),
        "full_name": row.get("full_name", ""),
        "email": row.get("email", ""),
    }


@app.post("/api/auth/login")
async def login(req: LoginRequest):
    try:
        supabase = get_supabase()
        response = supabase.table("pusers").select("*").eq("email", req.email).execute()
        if not response.data or len(response.data) == 0:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        stored = response.data[0]
        stored_pw = stored.get("password", "")
        try:
            if stored_pw.startswith("$2b$") or stored_pw.startswith("$2a$"):
                if bcrypt.checkpw(req.password.encode(), stored_pw.encode()):
                    return {"success": True, "user": user_to_dict(stored)}
            else:
                if req.password == stored_pw:
                    return {"success": True, "user": user_to_dict(stored)}
        except:
            if req.password == stored_pw:
                return {"success": True, "user": user_to_dict(stored)}
        raise HTTPException(status_code=401, detail="Invalid email or password")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/auth/register")
async def register(req: RegisterRequest):
    try:
        supabase = get_supabase()
        existing = supabase.table("pusers").select("id").eq("email", req.email).execute()
        if existing.data and len(existing.data) > 0:
            raise HTTPException(status_code=400, detail="Email already registered")
        hashed = bcrypt.hashpw(req.password.encode(), bcrypt.gensalt()).decode()
        response = supabase.table("pusers").insert({
            "email": req.email,
            "password": hashed,
            "full_name": req.name,
        }).execute()
        if response.data and len(response.data) > 0:
            return {"success": True, "user": user_to_dict(response.data[0])}
        raise HTTPException(status_code=500, detail="Registration failed")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/auth/supabase-sync")
async def supabase_sync(req: SupabaseSyncRequest):
    """Verify a Supabase Auth access token (Google OAuth / email-OTP sign-in)
    and return the matching app user, creating the `pusers` row if needed.

    The legacy `pusers` table is what `interview_history.user_id` FKs to, so
    Supabase users are mirrored here instead of using auth.users.id directly.
    """
    try:
        supabase = get_supabase()
        try:
            result = supabase.auth.get_user(req.access_token)
        except Exception:
            raise HTTPException(status_code=401, detail="Invalid or expired session")
        sb_user = getattr(result, "user", None)
        if not sb_user or not getattr(sb_user, "email", None):
            raise HTTPException(status_code=401, detail="Invalid or expired session")

        email = sb_user.email.lower().strip()
        meta = getattr(sb_user, "user_metadata", None) or {}
        full_name = (
            meta.get("full_name")
            or meta.get("name")
            or email.split("@")[0]
        )

        existing = supabase.table("pusers").select("*").eq("email", email).execute()
        if existing.data and len(existing.data) > 0:
            return {"success": True, "user": user_to_dict(existing.data[0])}

        # Unusable random password: this account signs in only via Supabase
        # (Google / OTP), never through the legacy password login.
        unusable = bcrypt.hashpw(secrets.token_urlsafe(32).encode(), bcrypt.gensalt()).decode()
        inserted = supabase.table("pusers").insert({
            "email": email,
            "password": unusable,
            "full_name": full_name,
        }).execute()
        if inserted.data and len(inserted.data) > 0:
            return {"success": True, "user": user_to_dict(inserted.data[0])}
        raise HTTPException(status_code=500, detail="Could not create user")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/history/{user_id}")
async def get_history(user_id: str):
    try:
        supabase = get_supabase()
        response = (
            supabase.table("interview_history")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )
        data = response.data or []
        seen = set()
        unique = []
        for entry in data:
            key = f"{entry.get('role', '')}|{entry.get('round_type', '')}|{entry.get('question', '')}|{entry.get('user_answer', '')}"
            if key not in seen:
                seen.add(key)
                unique.append(entry)
        return unique
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/interview/generate-question")
async def generate_question(req: GenerateQuestionRequest):
    try:
        if "Technical" in req.round_type:
            prompt = (
                f"Generate a {req.difficulty} difficulty coding interview question in the category of '{req.category}' "
                f"for a {req.role} role. "
                "If the category is DSA, focus on a high-quality problem (e.g., Arrays, Strings, Trees, DP) that is commonly asked in real interviews. "
                "The question should include a brief description of sample input/output format. "
                "Keep the question text and requirements EXTREMELY CONCISE (max 3-4 sentences total). "
                "Return ONLY the question text and requirements, no code. "
                "The question should expect the candidate to work with sample data provided in the interview environment (no file uploads needed)."
            )
        else:
            prompt = (
                f"Generate a {req.difficulty} difficulty behavioral/HR interview question focused on '{req.category}' "
                f"for a {req.role} role. "
                "The question should be a realistic industry scenario and concise (max 2 sentences). "
                "Return ONLY the question text. "
                "The question should be answerable without needing to upload any data files."
            )
        question = call_grok_api([{"role": "user", "content": prompt}])
        return {"question": question}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/interview/execute-code")
async def execute_code_route(req: ExecuteCodeRequest):
    try:
        if req.language == "sql":
            result = _exec_sql(req.code)
            return result
        
        api_key = os.environ.get("E2B_API_KEY")
        sandbox = Sandbox.create(api_key=api_key) if api_key else Sandbox.create()
        
        execution = sandbox.run_code(req.code)
        sandbox.kill()
        
        code_val = getattr(execution, 'exit_code', None)
        return {
            "stdout": "\n".join(execution.logs.stdout),
            "stderr": "\n".join(execution.logs.stderr),
            "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
            "code": code_val,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/interview/generate-feedback")
async def generate_feedback(req: GenerateFeedbackRequest):
    try:
        transcript_text = ""
        for i, entry in enumerate(req.transcript):
            transcript_text += f"\n### Question {i+1}\n{entry.question}\n\n### Answer {i+1}\n{entry.answer}\n\n"

        prompt = f"""
        You are an expert AI Interview Coach. The user just completed a {req.round} interview session with {len(req.transcript)} question(s).

        Here is the full transcript of the interview:
        {transcript_text}

        Evaluate the candidate's overall performance across all questions and provide a comprehensive review formatted exactly in this markdown structure:
        ### 1. Score / Performance Summary
        Give a score as "X/10" (for example "7/10") on the first line, then provide a summary of their performance.
        IMPORTANT: The score MUST be on its own line in the format "X/10" (e.g. "7/10" or "8.5/10").

        ### 2. Confidence Assessment
        Rate the candidate's confidence level as a percentage (0-100%).
        IMPORTANT: The confidence MUST be on its own line in the format "X%" (e.g. "85%").
        Consider: decisiveness in answers, lack of hesitation, clear articulation.

        ### 3. Clarity Assessment
        Rate the candidate's clarity of communication as a percentage (0-100%).
        IMPORTANT: The clarity MUST be on its own line in the format "X%" (e.g. "90%").
        Consider: well-structured answers, logical flow, easy to understand.

        ### 4. Ideal Answers / Approach
        [Briefly describe the ideal approach or code for each question asked]

        ### 5. Comprehensive Analysis
        [How the user's answers compare to the ideal benchmarks across the entire session]

        ### 6. Skill Gap Identification
        [Highlight recurring or specific themes where the candidate is lacking]

        ### 7. Suggestions for Improvement
        [Actionable advice for the candidate to improve their performance in future interviews]
        """

        feedback = call_grok_api([
            {"role": "system", "content": "You are a helpful and strict expert technical interviewer."},
            {"role": "user", "content": prompt}
        ], temperature=0.5)

        try:
            supabase = get_supabase()
            consolidated_q = "\n\n".join([f"Q{i+1}: {e.question}" for i, e in enumerate(req.transcript)])
            consolidated_a = "\n\n".join([f"A{i+1}: {e.answer}" for i, e in enumerate(req.transcript)])
            supabase.table("interview_history").insert({
                "user_id": req.user_id,
                "role": req.role,
                "round_type": req.round,
                "question": consolidated_q,
                "user_answer": consolidated_a,
                "feedback_report": feedback,
            }).execute()
        except Exception:
            pass

        return {"feedback": feedback}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat/send")
async def chat_send(req: ChatRequest):
    try:
        response = call_grok_api(req.messages)
        return {"response": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/health")
async def health():
    return {"status": "ok"}