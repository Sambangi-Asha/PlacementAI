
"""
Dashboard progress tracking.

Stores module exploration progress separately
for each authenticated user.
"""

import logging

from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy import (
    Column,
    Integer,
    String,
    UniqueConstraint
)

from sqlalchemy.exc import (
    IntegrityError,
    SQLAlchemyError
)

from pydantic import BaseModel

from database import Base, get_db
from security import current_user

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)

logger = logging.getLogger(__name__)

# ==================================================
# DATABASE MODEL
# ==================================================

class Progress(Base):

    __tablename__ = "progress"

    id = Column(
        Integer,
        primary_key=True
    )

    user_id = Column(
        Integer,
        nullable=False
    )

    module = Column(
        String,
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "module"
        ),
    )

# ==================================================
# SUPPORTED MODULES
# ==================================================

MODULES = (
    "resume",
    "coding",
    "interview",
    "learning",
    "company",
    "aptitude",
    "orchestrator"
)

# ==================================================
# REQUEST SCHEMA
# ==================================================

class Event(BaseModel):

    module: Literal[
        "resume",
        "coding",
        "interview",
        "learning",
        "company",
        "aptitude",
        "orchestrator"
    ]

# ==================================================
# GET USER PROGRESS
# ==================================================

@router.get("/progress")
def progress(
    user=Depends(current_user),
    db=Depends(get_db)
):

    try:

        records = (
            db.query(Progress)
            .filter_by(user_id=user.id)
            .all()
        )

        completed_set = {
            record.module
            for record in records
        }

        completed = [
            module
            for module in MODULES
            if module in completed_set
        ]

        total = len(MODULES)

        return {
            "completed": completed,
            "completed_count": len(completed),
            "total_modules": total,
            "progress_percentage": round(
                len(completed) / total * 100,
                2
            )
        }

    except SQLAlchemyError as exc:

        db.rollback()

        logger.error(
            "Dashboard progress retrieval failed: %s",
            type(exc).__name__
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to retrieve dashboard progress. "
                "Please try again."
            )
        ) from None

# ==================================================
# RECORD USER PROGRESS
# ==================================================

@router.post("/progress")
def record(
    event: Event,
    user=Depends(current_user),
    db=Depends(get_db)
):

    try:

        existing = (
            db.query(Progress)
            .filter_by(
                user_id=user.id,
                module=event.module
            )
            .first()
        )

        # Avoid duplicate progress records.

        if existing:

            return {
                "ok": True,
                "already_completed": True,
                "module": event.module
            }

        new_progress = Progress(
            user_id=user.id,
            module=event.module
        )

        db.add(new_progress)

        db.commit()

        return {
            "ok": True,
            "already_completed": False,
            "module": event.module
        }

    except IntegrityError:

        db.rollback()

        # Another simultaneous request may have
        # already saved the same module.

        try:

            existing = (
                db.query(Progress)
                .filter_by(
                    user_id=user.id,
                    module=event.module
                )
                .first()
            )

            if existing:

                return {
                    "ok": True,
                    "already_completed": True,
                    "module": event.module
                }

        except SQLAlchemyError:

            db.rollback()

        logger.error(
            "Dashboard progress integrity failure"
        )

        raise HTTPException(
            status_code=503,
            detail="Unable to save dashboard progress."
        ) from None

    except SQLAlchemyError as exc:

        db.rollback()

        logger.error(
            "Dashboard progress update failed: %s",
            type(exc).__name__
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to save dashboard progress. "
                "Please try again."
            )
        ) from None