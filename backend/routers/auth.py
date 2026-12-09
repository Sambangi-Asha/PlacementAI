from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from database import get_db
from models import User

from schemas import UserCreate, UserLogin

from security import (
    hash_password,
    verify_password,
    create_access_token
)

from rate_limiter import (
    login_limit,
    register_limit
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

# ==================================================
# REGISTRATION
# ==================================================

@router.post(
    "/register",
    dependencies=[Depends(register_limit)]
)
def register(
    user: UserCreate,
    db: Session = Depends(get_db)
):

    email = str(user.email)

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:

        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_user = User(
        name=user.name,
        email=email,
        password=hash_password(user.password)
    )

    try:

        db.add(new_user)
        db.commit()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=(
                "Unable to register. "
                "Email may already be registered."
            )
        )

    return {
        "message": "User registered successfully"
    }

# ==================================================
# LOGIN
# ==================================================

@router.post(
    "/login",
    dependencies=[Depends(login_limit)]
)
def login(
    user: UserLogin,
    db: Session = Depends(get_db)
):

    email = str(user.email)

    db_user = db.query(User).filter(
        User.email == email
    ).first()

    if not db_user:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not verify_password(
        user.password,
        db_user.password
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token({
        "sub": db_user.email
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "name": db_user.name
    }