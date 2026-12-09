
"""
Optional local Docker code runner.

Executes submitted code inside restricted Docker containers.
Never executes submitted code directly on the host.
"""

import os
import subprocess
import base64
import uuid

from threading import BoundedSemaphore
from functools import wraps

from fastapi import APIRouter
from pydantic import BaseModel, Field

router = APIRouter()

# ==================================================
# COMPILER CONFIGURATION
# ==================================================

MAX_CONCURRENT_EXECUTIONS = 2

EXECUTION_TIMEOUT = 20

MAX_OUTPUT_LENGTH = 16000

MAX_ERROR_LENGTH = 4000

execution_slots = BoundedSemaphore(
    MAX_CONCURRENT_EXECUTIONS
)

# ==================================================
# CONCURRENCY PROTECTION
# ==================================================

def limit_concurrent_execution(func):

    @wraps(func)
    def wrapper(*args, **kwargs):

        acquired = execution_slots.acquire(
            blocking=False
        )

        if not acquired:

            return {
                "error": (
                    "Code execution service is busy. "
                    "Please try again shortly."
                )
            }

        try:

            return func(*args, **kwargs)

        finally:

            execution_slots.release()

    return wrapper

# ==================================================
# REQUEST SCHEMA
# ==================================================

class CodeRequest(BaseModel):

    language: str = Field(
        min_length=1,
        max_length=30
    )

    code: str = Field(
        min_length=1,
        max_length=20000
    )

    stdin: str = Field(
        default="",
        max_length=10000
    )

# ==================================================
# SUPPORTED PROGRAMMING LANGUAGES
# ==================================================

COMMANDS = {

    "python": (
        "python:3.12-slim",
        "python /tmp/main.py",
        "main.py"
    ),

    "c": (
        "gcc:14",
        "gcc /tmp/main.c -o /tmp/main && /tmp/main",
        "main.c"
    ),

    "cpp": (
        "gcc:14",
        "g++ /tmp/main.cpp -o /tmp/main && /tmp/main",
        "main.cpp"
    ),

    "java": (
        "eclipse-temurin:21-jdk",
        "javac /tmp/Main.java && java -cp /tmp Main",
        "Main.java"
    )
}

LANGUAGE_ALIASES = {
    "c++": "cpp",
    "py": "python",
    "python3": "python"
}

# ==================================================
# HELPER FUNCTIONS
# ==================================================

def encode_text(value: str) -> str:

    return base64.b64encode(
        value.encode("utf-8")
    ).decode("ascii")

def cleanup_container(name: str):

    try:

        subprocess.run(
            [
                "docker",
                "rm",
                "-f",
                name
            ],
            capture_output=True,
            timeout=5
        )

    except (OSError, subprocess.TimeoutExpired):

        print(
            "[Compiler] Container cleanup "
            "could not be confirmed."
        )

# ==================================================
# CODE EXECUTION ENDPOINT
# ==================================================

@router.post("/run-code")
@limit_concurrent_execution
def run_code(data: CodeRequest):

    # --------------------------------------------------
    # Check whether Docker execution is enabled
    # --------------------------------------------------

    enabled = os.getenv(
        "ENABLE_LOCAL_DOCKER_RUNNER",
        "false"
    ).lower()

    if enabled != "true":

        return {
            "error": (
                "Code execution disabled. "
                "Enable the optional local Docker runner "
                "using README instructions. "
                "AI evaluation remains available."
            )
        }

    # --------------------------------------------------
    # Validate programming language
    # --------------------------------------------------

    language = data.language.lower().strip()

    language = LANGUAGE_ALIASES.get(
        language,
        language
    )

    if language not in COMMANDS:

        return {
            "error": (
                "Supported languages: "
                "Python, C, C++, Java (class Main)."
            )
        }

    # --------------------------------------------------
    # Validate submitted code
    # --------------------------------------------------

    if not data.code.strip():

        return {
            "error": "Please enter code before running."
        }

    # --------------------------------------------------
    # Select Docker image and execution command
    # --------------------------------------------------

    image, command, filename = COMMANDS[language]

    container_name = (
        "placement-" + uuid.uuid4().hex
    )

    encoded_code = encode_text(data.code)

    encoded_input = encode_text(data.stdin)

    # Submitted code and input are Base64 encoded
    # before being written inside the container.

    script = (
        f"echo '{encoded_code}' | base64 -d "
        f"> /tmp/{filename}; "
        f"echo '{encoded_input}' | base64 -d "
        f"> /tmp/input; "
        f"({command}) < /tmp/input 2>&1 "
        f"| head -c {MAX_OUTPUT_LENGTH}"
    )

    # --------------------------------------------------
    # Docker security restrictions
    # --------------------------------------------------

    args = [
        "docker",
        "run",

        "--rm",

        "--name",
        container_name,

        "--pull=never",

        "--network=none",

        "--read-only",

        "--tmpfs",
        "/tmp:rw,exec,size=64m",

        "--memory=512m",

        "--memory-swap=512m",

        "--cpus=1",

        "--pids-limit=64",

        "--cap-drop=ALL",

        "--security-opt=no-new-privileges",

        "--user=65534:65534",

        image,

        "sh",
        "-c",
        script
    ]

    print(
        f"[Compiler] Starting "
        f"{language} execution"
    )

    # --------------------------------------------------
    # Execute code inside Docker
    # --------------------------------------------------

    try:

        result = subprocess.run(
            args,
            capture_output=True,
            text=True,
            timeout=EXECUTION_TIMEOUT,
            errors="replace"
        )

        # Detect Docker-level execution failures.

        if result.returncode == 125:

            print(
                "[Compiler] Docker execution failed"
            )

            return {
                "error": (
                    "Docker could not start the container. "
                    "Ensure Docker Desktop is running "
                    "and the required image is available."
                )
            }

        print(
            "[Compiler] Execution completed"
        )

        return {
            "output": result.stdout[:MAX_OUTPUT_LENGTH],
            "runtime_error": result.stderr[:MAX_ERROR_LENGTH]
        }

    # --------------------------------------------------
    # Error handling
    # --------------------------------------------------

    except FileNotFoundError:

        return {
            "error": (
                "Docker is not installed or is not "
                "available in the system PATH."
            )
        }

    except subprocess.TimeoutExpired:

        print(
            "[Compiler] Execution timed out"
        )

        return {
            "error": "Execution timed out"
        }

    except OSError:

        print(
            "[Compiler] Unable to start Docker process"
        )

        return {
            "error": (
                "Unable to execute code. "
                "Please check Docker Desktop."
            )
        }

    # --------------------------------------------------
    # Always attempt container cleanup
    # --------------------------------------------------

    finally:

        cleanup_container(container_name)