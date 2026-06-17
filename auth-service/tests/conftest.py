"""
Test configuration.

Integration tests (test_auth.py) hit the real FastAPI app via an in-process
ASGI transport and require a live PostgreSQL database.

Run inside the Docker stack:
    docker compose exec auth-service pytest

Run locally (requires PostgreSQL accessible at localhost:5432):
    DATABASE_URL=postgresql+asyncpg://pfims_user:pfims_dev_password_2026@localhost:5432/pfims \
    JWT_SECRET_KEY=test-secret \
    pytest auth-service/
"""

import os
import uuid

import pytest
from httpx import ASGITransport, AsyncClient

# Set env vars before any app import so pydantic-settings can read them.
# setdefault means Docker-injected values (if already set) win.
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+asyncpg://pfims_user:pfims_dev_password_2026@localhost:5432/pfims",
)
os.environ.setdefault("JWT_SECRET_KEY", "test-only-jwt-secret-not-for-production")
os.environ.setdefault("JWT_ALGORITHM", "HS256")
os.environ.setdefault("ACCESS_TOKEN_EXPIRE_MINUTES", "15")
os.environ.setdefault("REFRESH_TOKEN_EXPIRE_DAYS", "7")


@pytest.fixture
async def client():
    from app.main import app

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest.fixture
async def registered_user(client: AsyncClient) -> dict:
    """Register a unique user and return their email, password, and tokens."""
    email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    resp = await client.post(
        "/auth/register",
        json={
            "email": email,
            "password": "TestPass123!",
            "first_name": "Alice",
            "last_name": "Smith",
            "date_of_birth": "1995-06-15",
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    return {
        "email": email,
        "password": "TestPass123!",
        "access_token": data["access_token"],
        "refresh_token": data["refresh_token"],
        "user": data["user"],
    }
