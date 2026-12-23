import os
import jwt

from datetime import datetime, timedelta, timezone
from typing import Any

from pwdlib import PasswordHash
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    raise RuntimeError(
        "SECRET_KEY is not set. Configure it in the environment or .env file."
    )
if SECRET_KEY.lower().startswith("replace_with_"):
    raise RuntimeError(
        "Replace the example SECRET_KEY with a unique random signing key."
    )

ALGORITHM = os.getenv("ALGORITHM", "HS256")
MINIMUM_KEY_BYTES = {"HS256": 32, "HS384": 48, "HS512": 64}
if ALGORITHM not in MINIMUM_KEY_BYTES:
    raise RuntimeError(
        "ALGORITHM must be one of HS256, HS384, or HS512."
    )
if len(SECRET_KEY.encode("utf-8")) < MINIMUM_KEY_BYTES[ALGORITHM]:
    raise RuntimeError(
        f"SECRET_KEY must be at least {MINIMUM_KEY_BYTES[ALGORITHM]} bytes "
        f"for {ALGORITHM}."
    )
try:
    ACCESS_TOKEN_EXPIRE_MINUTES = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
    )
except ValueError as exc:
    raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be an integer.") from exc

if ACCESS_TOKEN_EXPIRE_MINUTES <= 0:
    raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be positive.")

password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hash.verify(
        plain_password,
        hashed_password
    )


def create_access_token(data: dict[str, Any]) -> str:
    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )