"""
Integration tests for all auth endpoints.

Requires a running PostgreSQL database. Each test generates unique emails
(via UUID suffix) to avoid inter-test conflicts without needing rollbacks.

Run inside the Docker stack:
    docker compose exec auth-service pytest
"""

import uuid

import pytest
from httpx import AsyncClient


# ─── helper ──────────────────────────────────────────────────────────────────

async def _register(client: AsyncClient, email: str | None = None) -> tuple[str, dict]:
    email = email or f"t_{uuid.uuid4().hex[:8]}@example.com"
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
    return email, resp.json() if resp.status_code in (200, 201) else {}


# ── Registration ──────────────────────────────────────────────────────────────

async def test_register_returns_201(client: AsyncClient):
    _, resp = await _register(client)
    # The direct response; but _register returns parsed body, not the Response
    # Redo it properly:
    email = f"t_{uuid.uuid4().hex[:8]}@example.com"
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
    assert resp.status_code == 201


async def test_register_returns_tokens(client: AsyncClient):
    email = f"t_{uuid.uuid4().hex[:8]}@example.com"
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
    data = resp.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


async def test_register_user_in_response(client: AsyncClient):
    email = f"t_{uuid.uuid4().hex[:8]}@example.com"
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
    user = resp.json()["user"]
    assert user["email"] == email
    assert user["first_name"] == "Alice"
    assert "id" in user
    # Password must never appear in any response field
    assert "password" not in user
    assert "password_hash" not in user


async def test_register_duplicate_email_returns_409(client: AsyncClient):
    email = f"dup_{uuid.uuid4().hex[:8]}@example.com"
    payload = {
        "email": email,
        "password": "TestPass123!",
        "first_name": "A",
        "last_name": "B",
        "date_of_birth": "1990-01-01",
    }
    await client.post("/auth/register", json=payload)
    resp = await client.post("/auth/register", json=payload)
    assert resp.status_code == 409


async def test_register_short_password_returns_422(client: AsyncClient):
    resp = await client.post(
        "/auth/register",
        json={
            "email": f"t_{uuid.uuid4().hex[:8]}@example.com",
            "password": "abc",
            "first_name": "A",
            "last_name": "B",
            "date_of_birth": "1990-01-01",
        },
    )
    assert resp.status_code == 422


async def test_register_invalid_email_returns_422(client: AsyncClient):
    resp = await client.post(
        "/auth/register",
        json={
            "email": "not-an-email",
            "password": "TestPass123!",
            "first_name": "A",
            "last_name": "B",
            "date_of_birth": "1990-01-01",
        },
    )
    assert resp.status_code == 422


# ── Login ─────────────────────────────────────────────────────────────────────

async def test_login_success(client: AsyncClient):
    email = f"login_{uuid.uuid4().hex[:8]}@example.com"
    await client.post(
        "/auth/register",
        json={
            "email": email,
            "password": "TestPass123!",
            "first_name": "B",
            "last_name": "C",
            "date_of_birth": "1990-01-01",
        },
    )
    resp = await client.post("/auth/login", json={"email": email, "password": "TestPass123!"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()
    assert "refresh_token" in resp.json()


async def test_login_wrong_password_returns_401(client: AsyncClient):
    email = f"wp_{uuid.uuid4().hex[:8]}@example.com"
    await client.post(
        "/auth/register",
        json={
            "email": email,
            "password": "TestPass123!",
            "first_name": "B",
            "last_name": "C",
            "date_of_birth": "1990-01-01",
        },
    )
    resp = await client.post("/auth/login", json={"email": email, "password": "WrongPass999"})
    assert resp.status_code == 401


async def test_login_unknown_email_returns_401(client: AsyncClient):
    resp = await client.post(
        "/auth/login",
        json={"email": "nobody@nowhere.invalid", "password": "SomePassword1"},
    )
    assert resp.status_code == 401


# ── Token refresh ─────────────────────────────────────────────────────────────

async def test_refresh_returns_access_token(client: AsyncClient, registered_user: dict):
    resp = await client.post("/auth/refresh", json={"refresh_token": registered_user["refresh_token"]})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


async def test_refresh_invalid_token_returns_401(client: AsyncClient):
    resp = await client.post("/auth/refresh", json={"refresh_token": "completely-fake-token"})
    assert resp.status_code == 401


# ── Logout ────────────────────────────────────────────────────────────────────

async def test_logout_returns_204(client: AsyncClient, registered_user: dict):
    resp = await client.post("/auth/logout", json={"refresh_token": registered_user["refresh_token"]})
    assert resp.status_code == 204


async def test_refresh_after_logout_returns_401(client: AsyncClient, registered_user: dict):
    await client.post("/auth/logout", json={"refresh_token": registered_user["refresh_token"]})
    resp = await client.post("/auth/refresh", json={"refresh_token": registered_user["refresh_token"]})
    assert resp.status_code == 401


async def test_logout_unknown_token_returns_204(client: AsyncClient):
    # Idempotent — logging out a token that doesn't exist must not error
    resp = await client.post("/auth/logout", json={"refresh_token": "unknown-token"})
    assert resp.status_code == 204


# ── Profile ───────────────────────────────────────────────────────────────────

async def test_get_me_returns_profile(client: AsyncClient, registered_user: dict):
    resp = await client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {registered_user['access_token']}"},
    )
    assert resp.status_code == 200
    assert resp.json()["email"] == registered_user["email"]


async def test_get_me_no_token_returns_401(client: AsyncClient):
    resp = await client.get("/auth/me")
    assert resp.status_code == 401


async def test_get_me_bad_token_returns_401(client: AsyncClient):
    resp = await client.get(
        "/auth/me",
        headers={"Authorization": "Bearer this.is.garbage"},
    )
    assert resp.status_code == 401


async def test_get_me_after_fresh_login(client: AsyncClient):
    email = f"me_{uuid.uuid4().hex[:8]}@example.com"
    reg = await client.post(
        "/auth/register",
        json={
            "email": email,
            "password": "TestPass123!",
            "first_name": "Carol",
            "last_name": "Danvers",
            "date_of_birth": "1992-03-08",
        },
    )
    token = reg.json()["access_token"]
    resp = await client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["first_name"] == "Carol"
