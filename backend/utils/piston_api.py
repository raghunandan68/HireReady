import subprocess
import sys
import tempfile
import os
import shutil
import requests
from e2b_code_interpreter import Sandbox


AGENT_CODERUNNER_URL = "https://agent-gateway-kappa.vercel.app/v1/agent-coderunner/api/execute"


def get_sandbox():
    """Create E2B sandbox with runtimes pre-installed."""
    api_key = os.environ.get("E2B_API_KEY")
    sandbox = Sandbox.create(api_key=api_key) if api_key else Sandbox.create()
    
    # Install required runtimes
    _install_runtimes(sandbox)
    
    return sandbox


def _install_runtimes(sandbox):
    """Install all required runtimes in the E2B sandbox."""
    # Java JDK
    sandbox.files.execute("apt-get update && apt-get install -y openjdk-11-jdk 2>&1 | tail -5")
    
    # GCC for C
    sandbox.files.execute("apt-get update && apt-get install -y gcc 2>&1 | tail -5")
    
    # G++ for C++
    sandbox.files.execute("apt-get update && apt-get install -y g++ 2>&1 | tail -5")
    
    # Go
    sandbox.files.execute("apt-get update && apt-get install -y golang 2>&1 | tail -5")
    
    # Rust
    sandbox.files.execute("apt-get update && apt-get install -y rustc cargo 2>&1 | tail -5")
    
    # .NET SDK for C#
    sandbox.files.execute("apt-get update && apt-get install -y dotnet-sdk 2>&1 | tail -5")


def _exec_cloud(language, code):
    try:
        sandbox = get_sandbox()
        if language == "sql":
            # Execute SQL via Python sqlite3 in E2B sandbox
            python_code = (f"""
import sqlite3
conn = sqlite3.connect(':memory:')
cursor = conn.cursor()

code = "{code}"
cursor.execute(code)

if cursor.description:
    rows = cursor.fetchall()
    columns = [desc[0] for desc in cursor.description]
    output = []
    output.append(', '.join(columns))
    for row in rows:
        output.append(', '.join(str(v) for v in row))
    print('\\n'.join(output))
else:
    import re
    upper_code = code.strip().upper()
    if upper_code.startswith('CREATE'):
        print("Created table successfully.")
    elif upper_code.startswith('INSERT'):
        print("Inserted successfully.")
    elif upper_code.startswith('SELECT'):
        rows = cursor.fetchall()
        columns = [desc[0] for desc in cursor.description]
        output = []
        output.append(', '.join(columns))
        for row in rows:
            output.append(', '.join(str(v) for v in row))
        print('\\n'.join(output))
    else:
        conn.commit()
        print("Executed successfully.")
conn.close()
""")
            execution = sandbox.run_code(python_code)
            sandbox.kill()
            code_val = getattr(execution, 'exit_code', None)
            return {
                "stdout": "\n".join(execution.logs.stdout),
                "stderr": "\n".join(execution.logs.stderr),
                "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
                "code": code_val,
            }
        else:
            # Execute code via agent gateway for other languages
            response = requests.post(
                AGENT_CODERUNNER_URL,
                json={"language": language, "code": code},
                timeout=30,
            )

            if response.status_code == 200:
                data = response.json()
                return {
                    "stdout": data.get("stdout", ""),
                    "stderr": data.get("stderr", ""),
                    "output": data.get("stdout", "") + data.get("stderr", ""),
                    "code": data.get("exitCode", -1),
                }
            else:
                return None

    except requests.ConnectionError:
        return None
    except requests.Timeout:
        return {"error": "Cloud execution timed out (30s limit)."}
    except Exception as e:
        return {"error": f"Cloud execution failed: {str(e)}"}


def _exec_local(language, code):
    executors = {
        "python": _exec_python,
        "python3": _exec_python,
        "javascript": _exec_javascript,
        "nodejs": _exec_javascript,
        "java": _exec_java,
        "c": _exec_c,
        "cpp": _exec_cpp,
        "c++": _exec_cpp,
        "csharp": _exec_csharp,
        "c#": _exec_csharp,
        "go": _exec_go,
        "rust": _exec_rust,
        "ruby": _exec_ruby,
        "php": _exec_php,
        "kotlin": _exec_kotlin,
        "scala": _exec_scala,
        "swift": _exec_swift,
        "r": _exec_r,
        "perl": _exec_perl,
        "lua": _exec_lua,
        "haskell": _exec_haskell,
        "dart": _exec_dart,
        "julia": _exec_julia,
        "groovy": _exec_groovy,
        "clojure": _exec_clojure,
        "elixir": _exec_elixir,
        "fortran": _exec_fortran,
        "pascal": _exec_pascal,
        "bash": _exec_bash_local,
        "shell": _exec_bash_local,
        "sql": _exec_sql,
    }
    executor = executors.get(language)
    if executor:
        return executor(code)
    return None


def _exec_python(code):
    sandbox = get_sandbox()
    execution = sandbox.run_code(code)
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_javascript(code):
    sandbox = get_sandbox()
    execution = sandbox.run_code(code)
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_java(code):
    sandbox = get_sandbox()
    # Write Java file to sandbox
    sandbox.files.write("/tmp/Main.java", code)
    execution = sandbox.run_code("javac /tmp/Main.java && java -cp /tmp Main")
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_c(code):
    sandbox = get_sandbox()
    # Write C code to file
    sandbox.files.write("/tmp/code.c", code)
    # Compile and run
    execution = sandbox.run_code("gcc /tmp/code.c -o /tmp/code && /tmp/code")
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_cpp(code):
    sandbox = get_sandbox()
    sandbox.files.write("/tmp/code.cpp", code)
    execution = sandbox.run_code("g++ /tmp/code.cpp -o /tmp/code && /tmp/code")
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_csharp(code):
    sandbox = get_sandbox()
    sandbox.files.write("/tmp/code.csx", code)
    execution = sandbox.run_code("dotnet script run /tmp/code.csx")
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_go(code):
    sandbox = get_sandbox()
    sandbox.files.write("/tmp/main.go", code)
    execution = sandbox.run_code("go run /tmp/main.go")
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_rust(code):
    sandbox = get_sandbox()
    sandbox.files.write("/tmp/main.rs", code)
    execution = sandbox.run_code("rustc /tmp/main.rs -o /tmp/main && /tmp/main")
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_bash_local(code):
    sandbox = get_sandbox()
    execution = sandbox.run_code(code)
    sandbox.kill()
    code_val = getattr(execution, 'exit_code', None)
    return {
        "stdout": "\n".join(execution.logs.stdout),
        "stderr": "\n".join(execution.logs.stderr),
        "output": "\n".join(execution.logs.stdout + execution.logs.stderr),
        "code": code_val,
    }


def _exec_sql(code):
    try:
        import sqlite3
        conn = sqlite3.connect(":memory:")
        cursor = conn.cursor()

        # Execute all SQL statements separated by semicolons
        statements = [s.strip() for s in code.split(";") if s.strip()]
        last_stdout = "No valid SQL query found."
        
        for stmt in statements:
            comment_free = _strip_sql_comments(stmt)
            if comment_free.strip():
                try:
                    cursor.execute(comment_free)
                    if cursor.description:
                        rows = cursor.fetchall()
                        columns = [desc[0] for desc in cursor.description]
                        output = []
                        output.append(", ".join(columns))
                        for row in rows:
                            output.append(", ".join(str(v) for v in row))
                        last_stdout = "\n".join(output)
                    else:
                        conn.commit()
                        last_stdout = "Statement executed successfully."
                except Exception as e:
                    return {
                        "stdout": "",
                        "stderr": str(e),
                        "output": str(e),
                        "code": 1,
                    }
        
        return {
            "stdout": last_stdout,
            "stderr": "",
            "output": last_stdout,
            "code": 0,
        }
    except Exception as e:
        return {
            "stdout": "",
            "stderr": str(e),
            "output": str(e),
            "code": 1,
        }


def _strip_sql_comments(sql):
    result = []
    in_block_comment = False
    i = 0
    while i < len(sql):
        if in_block_comment:
            if i + 1 < len(sql) and sql[i] == '*' and sql[i+1] == '/':
                in_block_comment = False
                i += 2
            else:
                i += 1
            continue
        if i + 1 < len(sql) and sql[i] == '/' and sql[i+1] == '*':
            in_block_comment = True
            i += 2
            continue
        if i + 1 < len(sql) and sql[i] == '-' and sql[i+1] == '-':
            while i < len(sql) and sql[i] != '\n':
                i += 1
            continue
        result.append(sql[i])
        i += 1
    return "".join(result)


def execute_code(language, code):
    lang_key = language.lower().strip()

    if lang_key in CLOUD_LANGUAGES:
        cloud_lang = CLOUD_LANGUAGES[lang_key]
        result = _exec_cloud(cloud_lang, code)
        if result:
            return result

    result = _exec_local(lang_key, code)
    if result:
        return result

    if lang_key in CLOUD_LANGUAGES:
        return {"error": f"Cloud execution for '{language}' failed. Check your internet connection."}

    return {
        "error": (
            f"'{language}' requires a local runtime to be installed on your system. "
            f"Cloud execution (no install needed) is available for: Python, JavaScript, TypeScript, Bash. "
            f"To run '{language}' locally, install its runtime (e.g., Java JDK for Java, gcc for C)."
        )
    }


CLOUD_LANGUAGES = {
    "python": "python",
    "python3": "python",
    "javascript": "javascript",
    "nodejs": "javascript",
    "typescript": "typescript",
    "bash": "bash",
    "shell": "bash",
    "sql": "sql",
}


executors = {
    "python": _exec_python,
    "python3": _exec_python,
    "javascript": _exec_javascript,
    "nodejs": _exec_javascript,
    "java": _exec_java,
    "c": _exec_c,
    "cpp": _exec_cpp,
    "c++": _exec_cpp,
    "csharp": _exec_csharp,
    "c#": _exec_csharp,
    "go": _exec_go,
    "rust": _exec_rust,
    "bash": _exec_bash_local,
    "shell": _exec_bash_local,
    "sql": _exec_sql,
}