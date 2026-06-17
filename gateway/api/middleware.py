"""
JWT verification utilities for the gateway.

The gateway is the single JWT validation point in the system.  Backend services
trust the X-User-Id header injected here rather than validating the token
themselves (the finance service container is not reachable from outside Docker).

verify_jwt()  → returns (payload, None) on success or (None, JsonResponse 401)
finance_headers() → builds the internal headers the finance service expects
"""

from django.conf import settings
from django.http import JsonResponse
from jose import JWTError, jwt


def verify_jwt(request) -> tuple[dict | None, JsonResponse | None]:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None, JsonResponse(
            {"error": "Authorization header missing or not a Bearer token"},
            status=401,
        )

    token = auth_header[7:]  # strip "Bearer "
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
    except JWTError as exc:
        return None, JsonResponse({"error": f"Invalid token: {exc}"}, status=401)

    if payload.get("type") != "access":
        return None, JsonResponse({"error": "Not an access token"}, status=401)

    return payload, None


def finance_headers(payload: dict) -> dict:
    """
    Build the internal request headers the finance service requires.

    X-User-Id      — UUID string extracted from the JWT 'sub' claim.
    X-Date-Of-Birth — ISO 8601 date string from the JWT 'dob' claim.
                      Present only if the auth service included it (it always
                      does since Phase 5 auth update); the finance service
                      requires it only for GET /portfolio/retirement.
    """
    headers: dict = {"X-User-Id": payload["sub"]}
    if dob := payload.get("dob"):
        headers["X-Date-Of-Birth"] = dob
    return headers
