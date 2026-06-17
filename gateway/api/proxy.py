"""
Low-level HTTP proxy utility.

Each public function forwards the current Django request to a backend service
and returns a Django HttpResponse with the backend's status code and body.
Errors (timeout, connection refused) surface as 504/503 JSON responses so
the frontend always gets a well-formed reply.
"""

import httpx
from django.conf import settings
from django.http import HttpResponse

_TIMEOUT = 30.0

# Headers that must not be forwarded — they are connection-scoped or will be
# recalculated by httpx on the outbound request.
_HOP_BY_HOP = {
    "host",
    "content-length",
    "transfer-encoding",
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailers",
    "upgrade",
}


def _safe_headers(request) -> dict:
    """Forward a safe subset of the incoming request's headers."""
    return {
        k: v
        for k, v in request.headers.items()
        if k.lower() not in _HOP_BY_HOP
    }


def _to_django_response(backend: httpx.Response) -> HttpResponse:
    return HttpResponse(
        content=backend.content,
        status=backend.status_code,
        content_type=backend.headers.get("content-type", "application/json"),
    )


def proxy_request(
    base_url: str,
    path: str,
    request,
    extra_headers: dict | None = None,
) -> HttpResponse:
    """
    Forward *request* to *base_url + path*, merging in *extra_headers*.

    Query-string parameters are forwarded as-is.
    The request body is forwarded for POST / PUT / PATCH.
    """
    headers = _safe_headers(request)
    if extra_headers:
        headers.update(extra_headers)

    body = request.body if request.method in ("POST", "PUT", "PATCH") else None

    try:
        with httpx.Client(timeout=_TIMEOUT) as client:
            resp = client.request(
                method=request.method,
                url=f"{base_url.rstrip('/')}{path}",
                headers=headers,
                content=body,
                params=request.GET.dict(),
            )
        return _to_django_response(resp)

    except httpx.TimeoutException:
        return HttpResponse(
            '{"error":"Backend service timeout"}',
            status=504,
            content_type="application/json",
        )
    except httpx.ConnectError:
        return HttpResponse(
            '{"error":"Backend service unavailable"}',
            status=503,
            content_type="application/json",
        )


def proxy_to_auth(path: str, request, extra_headers: dict | None = None) -> HttpResponse:
    return proxy_request(settings.AUTH_SERVICE_URL, path, request, extra_headers)


def proxy_to_finance(path: str, request, extra_headers: dict | None = None) -> HttpResponse:
    return proxy_request(settings.FINANCE_SERVICE_URL, path, request, extra_headers)
