
"""
Centralized Gemini service for the AI Placement Assistant.

Features:
- Primary and optional fallback models
- Thread-safe client initialization
- Bounded concurrent API requests
- Controlled retries with exponential backoff and jitter
- Optional JSON response mode
- Request duration logging
- Safe error responses
"""

import os
import re
import time
import random
import logging
from collections import deque
from math import ceil

from pathlib import Path
from threading import Lock, BoundedSemaphore

from dotenv import load_dotenv
from fastapi import HTTPException

from google import genai
from google.genai import types

# ==================================================
# ENVIRONMENT CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[1]

load_dotenv(BASE_DIR / ".env")

MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.1-flash-lite"
).strip()

FALLBACK_MODEL = os.getenv(
    "GEMINI_FALLBACK_MODEL",
    ""
).strip()

REQUEST_TIMEOUT_MS = 30000

MAX_ATTEMPTS = 3

MAX_CONCURRENT_REQUESTS = 2

QUEUE_TIMEOUT_SECONDS = 30

RETRY_CODES = {
    408,
    429,
    500,
    502,
    503,
    504
}

FALLBACK_CODES = {
    408,
    500,
    502,
    503,
    504
}

logger = logging.getLogger(__name__)

# ==================================================
# THREAD-SAFE CLIENT INITIALIZATION
# ==================================================

_client = None

_client_lock = Lock()

_request_slots = BoundedSemaphore(
    MAX_CONCURRENT_REQUESTS
)


# Shared Gemini request-attempt budget for this process.
PUBLIC_DEMO_MODE = (
    os.getenv("PUBLIC_DEMO_MODE", "false").lower() == "true"
)

GEMINI_DAILY_REQUEST_LIMIT = int(
    os.getenv("GEMINI_DAILY_REQUEST_LIMIT", "100")
)

if GEMINI_DAILY_REQUEST_LIMIT < 1:
    raise RuntimeError("Invalid Gemini daily request limit.")

_budget_lock = Lock()
_budget_requests = deque()
BUDGET_WINDOW_SECONDS = 86400


def reserve_gemini_request():
    if not PUBLIC_DEMO_MODE:
        return

    with _budget_lock:
        now = time.monotonic()

        while _budget_requests and (
            now - _budget_requests[0] >= BUDGET_WINDOW_SECONDS
        ):
            _budget_requests.popleft()

        if len(_budget_requests) >= GEMINI_DAILY_REQUEST_LIMIT:
            retry_after = max(
                1,
                ceil(
                    BUDGET_WINDOW_SECONDS
                    - (now - _budget_requests[0])
                )
            )

            raise HTTPException(
                status_code=429,
                detail=(
                    "The public demo AI request budget has been "
                    "reached. Please try again later."
                ),
                headers={"Retry-After": str(retry_after)}
            )

        _budget_requests.append(now)


def get_client():

    global _client

    with _client_lock:

        if _client is not None:
            return _client

        api_key = os.getenv(
            "GOOGLE_API_KEY",
            ""
        ).strip()

        if not api_key:

            raise HTTPException(
                status_code=503,
                detail=(
                    "AI service is not configured. "
                    "Please contact the administrator."
                )
            )

        try:

            _client = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(
                    api_version="v1beta",
                    timeout=REQUEST_TIMEOUT_MS,
                    retry_options=types.HttpRetryOptions(
                        attempts=1
                    )
                )
            )

        except Exception as exc:

            logger.error(
                "Gemini initialization failed: %s",
                type(exc).__name__
            )

            raise HTTPException(
                status_code=503,
                detail="Unable to initialize AI service."
            ) from None

        return _client

# ==================================================
# ERROR CLASSIFICATION
# ==================================================

def get_error_code(exc):

    code = getattr(exc, "code", None)

    if code is None:

        code = getattr(
            exc,
            "status_code",
            None
        )

    try:

        return int(code)

    except (TypeError, ValueError):

        return None

def is_timeout_error(exc):

    return (
        isinstance(exc, TimeoutError)
        or "timeout" in type(exc).__name__.lower()
    )

def build_error_response(code, timeout=False):

    if timeout or code in (408, 504):

        return HTTPException(
            status_code=504,
            detail=(
                "AI service took too long to respond. "
                "Please try again."
            )
        )

    if code == 429:

        return HTTPException(
            status_code=429,
            detail=(
                "AI service quota or request limit reached. "
                "Please try again later."
            )
        )

    if code in (401, 403):

        return HTTPException(
            status_code=503,
            detail=(
                "AI service authentication failed. "
                "Please contact the administrator."
            )
        )

    if code == 404:

        return HTTPException(
            status_code=503,
            detail=(
                "The configured AI model is unavailable. "
                "Please contact the administrator."
            )
        )

    if code in RETRY_CODES:

        return HTTPException(
            status_code=503,
            detail=(
                "AI service is temporarily unavailable. "
                "Please try again later."
            )
        )

    return HTTPException(
        status_code=502,
        detail=(
            "AI service could not complete the request. "
            "Please try again."
        )
    )

# ==================================================
# FALLBACK CONFIGURATION
# ==================================================

def fallback_available():

    return bool(
        FALLBACK_MODEL
        and FALLBACK_MODEL != MODEL
    )

def can_use_fallback(code, timeout=False):

    return (
        fallback_available()
        and (
            timeout
            or code in FALLBACK_CODES
        )
    )

# ==================================================
# RETRY DELAY
# ==================================================

def calculate_retry_delay(attempt, code=None):

    base_delay = min(
        2 ** attempt,
        8
    )

    if code == 429:

        base_delay = max(
            base_delay,
            5
        )

    jitter = random.uniform(
        0,
        0.75
    )

    return base_delay + jitter

# ==================================================
# SINGLE GEMINI REQUEST
# ==================================================

def request_generation(
    client,
    model,
    prompt,
    json_mode=False
):

    acquired = _request_slots.acquire(
        timeout=QUEUE_TIMEOUT_SECONDS
    )

    if not acquired:

        raise HTTPException(
            status_code=503,
            detail=(
                "AI service is currently busy. "
                "Please try again shortly."
            )
        )

    try:

        request_options = {
            "model": model,
            "contents": prompt
        }

        if json_mode:

            request_options["config"] = (
                types.GenerateContentConfig(
                    response_mime_type="application/json"
                )
            )

        reserve_gemini_request()

        response = client.models.generate_content(
            **request_options
        )

        text = getattr(
            response,
            "text",
            None
        )

        if not isinstance(text, str) or not text.strip():

            raise HTTPException(
                status_code=502,
                detail=(
                    "AI service returned an empty response. "
                    "Please try again."
                )
            )

        return text.strip()

    finally:

        _request_slots.release()

# ==================================================
# GEMINI RESPONSE GENERATION
# ==================================================

def generate(
    prompt: str,
    retries: int = MAX_ATTEMPTS,
    *,
    json_mode: bool = False
) -> str:

    if not isinstance(prompt, str) or not prompt.strip():

        raise HTTPException(
            status_code=400,
            detail="AI prompt cannot be empty."
        )

    if (
        isinstance(retries, bool)
        or not isinstance(retries, int)
        or retries < 1
    ):

        retries = 1

    attempts = min(
        retries,
        MAX_ATTEMPTS
    )

    client = get_client()

    generation_start = time.perf_counter()

    active_model = MODEL

    for attempt in range(1, attempts + 1):

        attempt_start = time.perf_counter()

        try:

            logger.info(
                "Gemini request started: "
                "model=%s attempt=%s/%s json_mode=%s",
                active_model,
                attempt,
                attempts,
                json_mode
            )

            text = request_generation(
                client,
                active_model,
                prompt,
                json_mode
            )

            elapsed = (
                time.perf_counter()
                - attempt_start
            )

            total_elapsed = (
                time.perf_counter()
                - generation_start
            )

            logger.info(
                "Gemini request successful: "
                "model=%s attempt=%s/%s "
                "duration=%.2fs total=%.2fs "
                "response_length=%s",
                active_model,
                attempt,
                attempts,
                elapsed,
                total_elapsed,
                len(text)
            )

            return text

        except HTTPException:

            raise

        except Exception as exc:

            code = get_error_code(exc)

            timeout = is_timeout_error(exc)

            elapsed = (
                time.perf_counter()
                - attempt_start
            )

            logger.warning(
                "Gemini request failed: "
                "model=%s attempt=%s/%s "
                "status=%s type=%s duration=%.2fs",
                active_model,
                attempt,
                attempts,
                code,
                type(exc).__name__,
                elapsed
            )

            retryable = (
                timeout
                or code in RETRY_CODES
            )

            if not retryable or attempt >= attempts:

                raise build_error_response(
                    code,
                    timeout
                ) from None

            # Reserve the final available attempt
            # for fallback after eligible failures.

            if (
                active_model == MODEL
                and attempt == attempts - 1
                and can_use_fallback(code, timeout)
            ):

                active_model = FALLBACK_MODEL

                logger.warning(
                    "Switching to fallback model: %s",
                    active_model
                )

            delay = calculate_retry_delay(
                attempt,
                code
            )

            logger.info(
                "Retry scheduled in %.2fs",
                delay
            )

            time.sleep(delay)

    raise HTTPException(
        status_code=503,
        detail="AI service is temporarily unavailable."
    )

# ==================================================
# RESPONSE FORMATTING
# ==================================================

def strip_code_fences(text: str) -> str:

    if not isinstance(text, str):
        return ""

    text = text.strip()

    text = re.sub(
        r"^```[a-zA-Z]*\s*",
        "",
        text
    )

    text = re.sub(
        r"\s*```$",
        "",
        text
    )

    return text.strip()