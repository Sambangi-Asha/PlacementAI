
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Lock
from time import monotonic

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile
)

from security import current_user
from rate_limiter import ai_limit, resume_upload_limit
from agents.resume_agent import analyze_resume
from services.resume_parser import extract_text

router = APIRouter(
    prefix="/resume",
    tags=["Resume Agent"]
)

# ==================================================
# RESUME STORAGE CONFIGURATION
# ==================================================

RESUME_TTL_SECONDS = 900

MAX_CACHED_RESUMES = 100

MAX_FILE_SIZE = 5 * 1024 * 1024

MAX_RESUME_LENGTH = 30000

# ==================================================
# THREAD-SAFE TEMPORARY RESUME STORAGE
# ==================================================

class ResumeStore:

    def __init__(
        self,
        ttl=RESUME_TTL_SECONDS,
        max_entries=MAX_CACHED_RESUMES
    ):

        self.ttl = ttl
        self.max_entries = max_entries
        self.entries = {}
        self.lock = Lock()

    def _cleanup(self, now):

        expired = [
            user_id
            for user_id, entry in self.entries.items()
            if entry["expires_at"] <= now
        ]

        for user_id in expired:
            self.entries.pop(user_id, None)

    def save(self, user_id, text):

        with self.lock:

            now = monotonic()

            self._cleanup(now)

            if (
                user_id not in self.entries
                and len(self.entries) >= self.max_entries
            ):

                raise HTTPException(
                    status_code=503,
                    detail=(
                        "Resume service is temporarily busy. "
                        "Please try again later."
                    )
                )

            self.entries[user_id] = {
                "text": text,
                "expires_at": now + self.ttl
            }

    def remove(self, user_id):

        with self.lock:

            self._cleanup(monotonic())

            self.entries.pop(user_id, None)

    def consume(self, user_id):

        with self.lock:

            self._cleanup(monotonic())

            entry = self.entries.pop(
                user_id,
                None
            )

            if entry is None:
                return None

            return entry["text"]

resume_store = ResumeStore()

# ==================================================
# RESUME UPLOAD
# ==================================================

@router.post(
    "/upload",
    dependencies=[Depends(resume_upload_limit)]
)
def upload_resume(
    file: UploadFile = File(...),
    user=Depends(current_user)
):

    # Remove previous cached resume before processing
    # a new upload.

    resume_store.remove(user.id)

    try:

        suffix = Path(
            file.filename or ""
        ).suffix.lower()

        if suffix not in (".pdf", ".docx"):

            raise HTTPException(
                status_code=400,
                detail="Only PDF or DOCX files are allowed"
            )

        data = file.file.read(
            MAX_FILE_SIZE + 1
        )

        if len(data) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,
                detail="Maximum file size is 5 MB"
            )

        if not data:

            raise HTTPException(
                status_code=422,
                detail="The uploaded file is empty"
            )

        try:

            with TemporaryDirectory() as tmp:

                path = Path(tmp) / (
                    "resume" + suffix
                )

                path.write_bytes(data)

                text = extract_text(
                    str(path)
                )

        except Exception:

            raise HTTPException(
                status_code=400,
                detail="Could not read resume"
            )

        if not isinstance(text, str) or not text.strip():

            raise HTTPException(
                status_code=422,
                detail="Upload a text-based resume"
            )

        if len(text) > MAX_RESUME_LENGTH:

            raise HTTPException(
                status_code=422,
                detail=(
                    "Resume text exceeds the "
                    "30000-character limit."
                )
            )

        resume_store.save(
            user.id,
            text.strip()
        )

        return {
            "success": True,
            "message": (
                "Resume uploaded. Analysis sends "
                "extracted text to Gemini."
            ),
            "expires_in_seconds": RESUME_TTL_SECONDS
        }

    finally:

        file.file.close()

# ==================================================
# RESUME ANALYSIS
# ==================================================

@router.post(
    "/analyze",
    dependencies=[Depends(ai_limit)]
)
def analyze_resume_api(
    user=Depends(current_user)
):

    # Atomically retrieve and remove the resume
    # before sending it for analysis.

    text = resume_store.consume(user.id)

    if not text:

        raise HTTPException(
            status_code=404,
            detail=(
                "Resume is missing or has expired. "
                "Please upload your resume again."
            )
        )

    report = analyze_resume(text)

    return {
        "success": True,
        "report": report
    }