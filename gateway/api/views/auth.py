"""
Auth proxy views.

Public routes (register, login, refresh, logout) are forwarded with no JWT
check — the credentials or tokens in the body are sufficient for the auth
service to handle them.

Protected route (me) validates the JWT at the gateway level before forwarding,
so the auth service's own get_current_user dependency also validates it.
"""

from django.views.decorators.csrf import csrf_exempt

from api.middleware import verify_jwt
from api.proxy import proxy_to_auth


@csrf_exempt
def register(request):
    return proxy_to_auth("/auth/register", request)


@csrf_exempt
def login(request):
    return proxy_to_auth("/auth/login", request)


@csrf_exempt
def refresh(request):
    return proxy_to_auth("/auth/refresh", request)


@csrf_exempt
def logout(request):
    return proxy_to_auth("/auth/logout", request)


@csrf_exempt
def me(request):
    _, error = verify_jwt(request)
    if error:
        return error
    return proxy_to_auth("/auth/me", request)
