"""
Pure unit tests for security.py — no database, no network, no I/O.
These run instantly and in any environment.
"""

import os

os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://unused:unused@localhost/unused")
os.environ.setdefault("JWT_SECRET_KEY", "test-only-jwt-secret-not-for-production")

from datetime import datetime, timezone

from jose import jwt

from app.config import settings
from app.security import (
    create_access_token,
    create_refresh_token,
    decode_access_token,
    hash_password,
    hash_token,
    verify_password,
)


# ── Password hashing ──────────────────────────────────────────────────────────

def test_password_hash_not_plaintext():
    assert hash_password("mypassword") != "mypassword"


def test_password_hash_bcrypt_prefix():
    assert hash_password("mypassword").startswith("$2b$")


def test_verify_correct_password():
    hashed = hash_password("correct_horse")
    assert verify_password("correct_horse", hashed) is True


def test_verify_wrong_password():
    hashed = hash_password("correct_horse")
    assert verify_password("battery_staple", hashed) is False


def test_two_hashes_of_same_password_differ():
    # bcrypt salts are random — same input must not produce same output
    h1 = hash_password("same_password")
    h2 = hash_password("same_password")
    assert h1 != h2


# ── JWT access token ──────────────────────────────────────────────────────────

def test_access_token_subject():
    token = create_access_token("user-abc-123")
    assert decode_access_token(token)["sub"] == "user-abc-123"


def test_access_token_type_claim():
    token = create_access_token("user-abc-123")
    assert decode_access_token(token)["type"] == "access"


def test_access_token_not_yet_expired():
    token = create_access_token("user-abc-123")
    raw = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    exp = datetime.fromtimestamp(raw["exp"], tz=timezone.utc)
    assert exp > datetime.now(timezone.utc)


def test_access_token_includes_dob_claim_when_provided():
    from datetime import date as date_type
    dob = date_type(1995, 6, 15)
    token = create_access_token("user-abc-123", dob)
    assert decode_access_token(token)["dob"] == "1995-06-15"


def test_access_token_omits_dob_claim_when_not_provided():
    token = create_access_token("user-abc-123")
    assert "dob" not in decode_access_token(token)


def test_different_user_ids_produce_different_tokens():
    t1 = create_access_token("user-1")
    t2 = create_access_token("user-2")
    assert t1 != t2


# ── Refresh token ─────────────────────────────────────────────────────────────

def test_refresh_token_sufficient_length():
    # token_urlsafe(32) → ~43 base64url chars; we want at least 40
    assert len(create_refresh_token()) >= 40


def test_refresh_tokens_are_unique():
    assert create_refresh_token() != create_refresh_token()


# ── Token hashing ─────────────────────────────────────────────────────────────

def test_token_hash_is_deterministic():
    raw = "some-raw-token"
    assert hash_token(raw) == hash_token(raw)


def test_token_hash_differs_from_input():
    raw = "some-raw-token"
    assert hash_token(raw) != raw


def test_different_tokens_have_different_hashes():
    assert hash_token("token-a") != hash_token("token-b")


def test_token_hash_is_hex_string():
    result = hash_token("any-token")
    # SHA-256 → 64 hex chars
    assert len(result) == 64
    assert all(c in "0123456789abcdef" for c in result)
