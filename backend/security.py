
"""
Authentication and security utilities.

Uses bcrypt for password hashing and PyJWT
for HS256 access token generation and verification.
"""

import os
import bcrypt
import jwt

from pathlib import Path
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv

from fastapi import Depends, HTTPException

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from sqlalchemy.orm import Session

from database import get_db
from models import User


# ==================================================
# SECURITY CONFIGURATION
# ==================================================

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.getenv("SECRET_KEY", "").strip()

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 60

if len(SECRET_KEY) < 32:

    raise RuntimeError(
        "SECRET_KEY must be configured in .env "
        "and contain at least 32 characters."
    )


bearer_scheme = HTTPBearer(
    auto_error=False
)


# ==================================================
# PASSWORD VALIDATION
# ==================================================

def _to_bytes(password: str) -> bytes:

    if not isinstance(password, str):

        raise ValueError(
            "Password must be a string."
        )

    encoded = password.encode("utf-8")

    if len(encoded) > 72:

        raise ValueError(
            "Password must not exceed 72 bytes."
        )

    return encoded


# ==================================================
# PASSWORD HASHING
# ==================================================

def hash_password(password: str) -> str:

    encoded = _to_bytes(password)

    if len(password) < 8:

        raise ValueError(
            "Password must contain at least "
            "8 characters."
        )

    hashed = bcrypt.hashpw(
        encoded,
        bcrypt.gensalt()
    )

    return hashed.decode("utf-8")


# ==================================================
# PASSWORD VERIFICATION
# ==================================================

def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:

    try:

        return bcrypt.checkpw(
            _to_bytes(plain_password),
            hashed_password.encode("utf-8")
        )

    except (
        ValueError,
        TypeError,
        AttributeError
    ):

        return False


# ==================================================
# JWT TOKEN GENERATION
# ==================================================

def create_access_token(data: dict) -> str:

    payload = data.copy()

    subject = payload.get("sub")

    if (
        not isinstance(subject, str)
        or not subject.strip()
    ):

        raise ValueError(
            "Token subject is required."
        )

    now = datetime.now(timezone.utc)

    payload.update({
        "iat": now,
        "exp": now + timedelta(
            minutes=ACCESS_TOKEN_EXPIRE_MINUTES
        )
    })

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


# ==================================================
# AUTHENTICATION ERROR
# ==================================================

def authentication_error():

    return HTTPException(
        status_code=401,
        detail="Please sign in again",
        headers={
            "WWW-Authenticate": "Bearer"
        }
    )


# ==================================================
# CURRENT AUTHENTICATED USER
# ==================================================

def current_user(
    credentials: HTTPAuthorizationCredentials = Depends(
        bearer_scheme
    ),
    db: Session = Depends(get_db)
):

    if credentials is None:

        raise authentication_error()

    if credentials.scheme.lower() != "bearer":

        raise authentication_error()

    token = credentials.credentials

    try:

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={
                "require": ["exp", "sub"]
            }
        )

        email = payload.get("sub")

        if (
            not isinstance(email, str)
            or not email.strip()
        ):

            raise authentication_error()

    except jwt.InvalidTokenError:

        raise authentication_error() from None

    user = (
        db.query(User)
        .filter(User.email == email)
        .first()
    )

    if user is None:

        raise authentication_error()

    return user
