import requests
import subprocess
import sys
import tempfile
import os

PISTON_API_URL = os.getenv("PISTON_INSTANCE_URL", "https://emkc.org/api/v2/piston/execute")

LANGUAGE_MAP = {
    "python": {"language": "python", "version": "3.10.0"},
    "javascript": {"language": "javascript", "version": "18.15.0"},
    "c_cpp": {"language": "c++", "version": "10.2.0"},
    "java": {"language": "java", "version": "15.0.2"},
    "csharp": {"language": "csharp", "version": "6.12.0"},
    "c": {"language": "c", "version": "10.2.0"}
}

def execute_code(language, code):
    if language == "python":
        return execute_python_locally(code)

    lang_info = LANGUAGE_MAP.get(language)
    if not lang_info:
        return {"error": f"Unsupported language: {language}"}

    payload = {
        "language": lang_info["language"],
        "version": lang_info["version"],
        "files": [{"content": code}]
    }
    try:
        response = requests.post(PISTON_API_URL, json=payload, timeout=15)
        if response.status_code in (401, 403, 404):
            return {"error": f"Piston API returned {response.status_code}. Public API may be discontinued."}
        response.raise_for_status()
        result = response.json()
        run_res = result.get("run", {})
        return {
            "stdout": run_res.get("stdout", ""),
            "stderr": run_res.get("stderr", ""),
            "output": run_res.get("output", ""),
            "code": run_res.get("code", 0)
        }
    except Exception as e:
        return {"error": f"API Error: {str(e)}"}

def execute_python_locally(code):
    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".py", delete=False, mode='w', encoding='utf-8') as f:
            f.write(code)
            temp_path = f.name
        result = subprocess.run(
            [sys.executable, temp_path],
            input="",
            capture_output=True,
            text=True,
            timeout=15
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "output": result.stdout + result.stderr,
            "code": result.returncode
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except Exception as e:
        return {"error": f"Local execution error: {str(e)}"}
    finally:
        if temp_path and os.path.exists(temp_path):
            os.unlink(temp_path)
