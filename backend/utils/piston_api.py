import subprocess
import sys
import tempfile
import os
import shutil
import requests


AGENT_CODERUNNER_URL = "https://agent-gateway-kappa.vercel.app/v1/agent-coderunner/api/execute"

CLOUD_LANGUAGES = {
    "python": "python",
    "python3": "python",
    "javascript": "javascript",
    "nodejs": "javascript",
    "typescript": "typescript",
    "bash": "bash",
    "shell": "bash",
}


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


def _exec_cloud(language, code):
    try:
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
    except Exception:
        return None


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
    }
    executor = executors.get(language)
    if executor:
        return executor(code)
    return None


def _run(cmd, code, suffix, timeout=15):
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False, mode="w", encoding="utf-8") as f:
            f.write(code)
            tmp_path = f.name
        result = subprocess.run(
            [*cmd, tmp_path],
            capture_output=True, text=True, timeout=timeout,
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "output": result.stdout + result.stderr,
            "code": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": f"Execution timed out ({timeout}s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Execution error: {str(e)}"}
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)


def _exec_python(code):
    result = _run([sys.executable], code, ".py")
    if result is None:
        return None
    return result


def _exec_javascript(code):
    result = _run(["node"], code, ".js")
    if result is None:
        return None
    return result


def _exec_java(code):
    tmpdir = tempfile.mkdtemp()
    try:
        java_file = os.path.join(tmpdir, "Main.java")
        with open(java_file, "w", encoding="utf-8") as f:
            f.write(code)

        compile_res = subprocess.run(
            ["javac", java_file],
            capture_output=True, text=True, timeout=15,
        )
        if compile_res.returncode != 0:
            return {
                "stdout": "",
                "stderr": compile_res.stderr,
                "output": compile_res.stderr,
                "code": compile_res.returncode,
            }

        run_res = subprocess.run(
            ["java", "-cp", tmpdir, "Main"],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": run_res.stdout,
            "stderr": run_res.stderr,
            "output": run_res.stdout + run_res.stderr,
            "code": run_res.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Java execution error: {str(e)}"}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _exec_c(code):
    tmp_in = None
    tmp_out = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".c", delete=False, mode="w", encoding="utf-8") as f:
            f.write(code)
            tmp_in = f.name
        tmp_out = tmp_in.replace(".c", ".out")
        compile_res = subprocess.run(
            ["gcc", tmp_in, "-o", tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        if compile_res.returncode != 0:
            return {
                "stdout": "",
                "stderr": compile_res.stderr,
                "output": compile_res.stderr,
                "code": compile_res.returncode,
            }
        run_res = subprocess.run(
            [tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": run_res.stdout,
            "stderr": run_res.stderr,
            "output": run_res.stdout + run_res.stderr,
            "code": run_res.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"C execution error: {str(e)}"}
    finally:
        if tmp_in and os.path.exists(tmp_in):
            os.unlink(tmp_in)
        if tmp_out and os.path.exists(tmp_out):
            os.unlink(tmp_out)


def _exec_cpp(code):
    tmp_in = None
    tmp_out = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".cpp", delete=False, mode="w", encoding="utf-8") as f:
            f.write(code)
            tmp_in = f.name
        tmp_out = tmp_in.replace(".cpp", ".out")
        compile_res = subprocess.run(
            ["g++", tmp_in, "-o", tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        if compile_res.returncode != 0:
            return {
                "stdout": "",
                "stderr": compile_res.stderr,
                "output": compile_res.stderr,
                "code": compile_res.returncode,
            }
        run_res = subprocess.run(
            [tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": run_res.stdout,
            "stderr": run_res.stderr,
            "output": run_res.stdout + run_res.stderr,
            "code": run_res.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"C++ execution error: {str(e)}"}
    finally:
        if tmp_in and os.path.exists(tmp_in):
            os.unlink(tmp_in)
        if tmp_out and os.path.exists(tmp_out):
            os.unlink(tmp_out)


def _exec_csharp(code):
    result = _run(["dotnet-script"], code, ".csx")
    if result is None:
        result = _run(["csc"], code, ".cs")
    return result


def _exec_go(code):
    tmpdir = tempfile.mkdtemp()
    try:
        go_file = os.path.join(tmpdir, "main.go")
        with open(go_file, "w", encoding="utf-8") as f:
            f.write(code)
        result = subprocess.run(
            ["go", "run", go_file],
            capture_output=True, text=True, timeout=15,
            cwd=tmpdir,
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "output": result.stdout + result.stderr,
            "code": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Go execution error: {str(e)}"}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _exec_rust(code):
    tmpdir = tempfile.mkdtemp()
    try:
        rs_file = os.path.join(tmpdir, "main.rs")
        with open(rs_file, "w", encoding="utf-8") as f:
            f.write(code)
        tmp_out = os.path.join(tmpdir, "main")
        compile_res = subprocess.run(
            ["rustc", rs_file, "-o", tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        if compile_res.returncode != 0:
            return {
                "stdout": "",
                "stderr": compile_res.stderr,
                "output": compile_res.stderr,
                "code": compile_res.returncode,
            }
        run_res = subprocess.run(
            [tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": run_res.stdout,
            "stderr": run_res.stderr,
            "output": run_res.stdout + run_res.stderr,
            "code": run_res.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Rust execution error: {str(e)}"}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _exec_ruby(code):
    return _run(["ruby"], code, ".rb")


def _exec_php(code):
    return _run(["php"], code, ".php")


def _exec_kotlin(code):
    tmpdir = tempfile.mkdtemp()
    try:
        kt_file = os.path.join(tmpdir, "Main.kt")
        with open(kt_file, "w", encoding="utf-8") as f:
            f.write(code)
        jar_path = os.path.join(tmpdir, "Main.jar")
        compile_res = subprocess.run(
            ["kotlinc", kt_file, "-include-runtime", "-d", jar_path],
            capture_output=True, text=True, timeout=30,
        )
        if compile_res.returncode != 0:
            return {
                "stdout": "",
                "stderr": compile_res.stderr,
                "output": compile_res.stderr,
                "code": compile_res.returncode,
            }
        run_res = subprocess.run(
            ["java", "-jar", jar_path],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": run_res.stdout,
            "stderr": run_res.stderr,
            "output": run_res.stdout + run_res.stderr,
            "code": run_res.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (30s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Kotlin execution error: {str(e)}"}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _exec_scala(code):
    tmpdir = tempfile.mkdtemp()
    try:
        scala_file = os.path.join(tmpdir, "Main.scala")
        with open(scala_file, "w", encoding="utf-8") as f:
            f.write(code)
        result = subprocess.run(
            ["scala", scala_file],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "output": result.stdout + result.stderr,
            "code": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Scala execution error: {str(e)}"}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _exec_swift(code):
    return _run(["swift"], code, ".swift")


def _exec_r(code):
    result = _run(["Rscript"], code, ".R")
    return result


def _exec_perl(code):
    return _run(["perl"], code, ".pl")


def _exec_lua(code):
    return _run(["lua"], code, ".lua")


def _exec_haskell(code):
    tmpdir = tempfile.mkdtemp()
    try:
        hs_file = os.path.join(tmpdir, "Main.hs")
        with open(hs_file, "w", encoding="utf-8") as f:
            f.write(code)
        compile_res = subprocess.run(
            ["ghc", hs_file, "-o", os.path.join(tmpdir, "Main")],
            capture_output=True, text=True, timeout=15,
        )
        if compile_res.returncode != 0:
            return {
                "stdout": "",
                "stderr": compile_res.stderr,
                "output": compile_res.stderr,
                "code": compile_res.returncode,
            }
        run_res = subprocess.run(
            [os.path.join(tmpdir, "Main")],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": run_res.stdout,
            "stderr": run_res.stderr,
            "output": run_res.stdout + run_res.stderr,
            "code": run_res.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Haskell execution error: {str(e)}"}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _exec_dart(code):
    tmpdir = tempfile.mkdtemp()
    try:
        dart_file = os.path.join(tmpdir, "main.dart")
        with open(dart_file, "w", encoding="utf-8") as f:
            f.write(code)
        result = subprocess.run(
            ["dart", "run", dart_file],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "output": result.stdout + result.stderr,
            "code": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Dart execution error: {str(e)}"}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _exec_julia(code):
    return _run(["julia"], code, ".jl")


def _exec_groovy(code):
    result = _run(["groovy"], code, ".groovy")
    return result


def _exec_clojure(code):
    tmpdir = tempfile.mkdtemp()
    try:
        clj_file = os.path.join(tmpdir, "main.clj")
        with open(clj_file, "w", encoding="utf-8") as f:
            f.write(code)
        result = subprocess.run(
            ["clojure", clj_file],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "output": result.stdout + result.stderr,
            "code": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Clojure execution error: {str(e)}"}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def _exec_elixir(code):
    result = _run(["elixir"], code, ".ex")
    return result


def _exec_fortran(code):
    tmp_in = None
    tmp_out = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".f90", delete=False, mode="w", encoding="utf-8") as f:
            f.write(code)
            tmp_in = f.name
        tmp_out = tmp_in.replace(".f90", ".out")
        compile_res = subprocess.run(
            ["gfortran", tmp_in, "-o", tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        if compile_res.returncode != 0:
            return {
                "stdout": "",
                "stderr": compile_res.stderr,
                "output": compile_res.stderr,
                "code": compile_res.returncode,
            }
        run_res = subprocess.run(
            [tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": run_res.stdout,
            "stderr": run_res.stderr,
            "output": run_res.stdout + run_res.stderr,
            "code": run_res.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Fortran execution error: {str(e)}"}
    finally:
        if tmp_in and os.path.exists(tmp_in):
            os.unlink(tmp_in)
        if tmp_out and os.path.exists(tmp_out):
            os.unlink(tmp_out)


def _exec_pascal(code):
    tmp_in = None
    tmp_out = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".pas", delete=False, mode="w", encoding="utf-8") as f:
            f.write(code)
            tmp_in = f.name
        tmp_out = tmp_in.replace(".pas", ".out")
        compile_res = subprocess.run(
            ["fpc", tmp_in, "-o" + tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        if compile_res.returncode != 0:
            return {
                "stdout": "",
                "stderr": compile_res.stderr,
                "output": compile_res.stderr,
                "code": compile_res.returncode,
            }
        run_res = subprocess.run(
            [tmp_out],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": run_res.stdout,
            "stderr": run_res.stderr,
            "output": run_res.stdout + run_res.stderr,
            "code": run_res.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Pascal execution error: {str(e)}"}
    finally:
        if tmp_in and os.path.exists(tmp_in):
            os.unlink(tmp_in)
        if tmp_out and os.path.exists(tmp_out):
            os.unlink(tmp_out)


def _exec_bash_local(code):
    try:
        result = subprocess.run(
            ["bash", "-c", code],
            capture_output=True, text=True, timeout=15,
        )
        return {
            "stdout": result.stdout,
            "stderr": result.stderr,
            "output": result.stdout + result.stderr,
            "code": result.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"error": "Execution timed out (15s limit)."}
    except FileNotFoundError:
        return None
    except Exception as e:
        return {"error": f"Bash execution error: {str(e)}"}
