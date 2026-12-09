
from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    field_validator
)

class UserCreate(BaseModel):

    name: str = Field(
        min_length=1,
        max_length=100
    )

    email: EmailStr

    password: str = Field(
        min_length=8,
        max_length=72
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):

        value = value.strip()

        if not value:
            raise ValueError(
                "Name cannot be empty."
            )

        return value

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):

        if len(value.encode("utf-8")) > 72:

            raise ValueError(
                "Password must not exceed 72 UTF-8 bytes."
            )

        return value

class UserLogin(BaseModel):

    email: EmailStr

    password: str = Field(
        min_length=1,
        max_length=72
    )

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):

        if len(value.encode("utf-8")) > 72:

            raise ValueError(
                "Invalid password length."
            )

        return value