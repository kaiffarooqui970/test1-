"""
Finance proxy views.

Every route validates the JWT, then injects X-User-Id (and X-Date-Of-Birth
when the dob claim is present) before forwarding to the finance service.

The finance service never communicates directly with the auth service at
runtime — all user identity is supplied via the injected headers.
"""

from django.views.decorators.csrf import csrf_exempt

from api.middleware import finance_headers, verify_jwt
from api.proxy import proxy_to_finance


def _finance(path: str, request):
    """Validate JWT and proxy to the finance service at *path*."""
    payload, error = verify_jwt(request)
    if error:
        return error
    return proxy_to_finance(path, request, extra_headers=finance_headers(payload))


# ── Investments ───────────────────────────────────────────────────────────────

@csrf_exempt
def investments(request):
    return _finance("/investments", request)


@csrf_exempt
def investment_detail(request, id):
    return _finance(f"/investments/{id}", request)


# ── Income sources ────────────────────────────────────────────────────────────

@csrf_exempt
def income(request):
    return _finance("/income", request)


@csrf_exempt
def income_detail(request, id):
    return _finance(f"/income/{id}", request)


# ── Expenditures ──────────────────────────────────────────────────────────────

@csrf_exempt
def expenditures(request):
    return _finance("/expenditures", request)


@csrf_exempt
def expenditure_detail(request, id):
    return _finance(f"/expenditures/{id}", request)


# ── Portfolio ─────────────────────────────────────────────────────────────────

@csrf_exempt
def portfolio_overview(request):
    return _finance("/portfolio/overview", request)


@csrf_exempt
def portfolio_retirement(request):
    return _finance("/portfolio/retirement", request)


@csrf_exempt
def portfolio_retirement_settings(request):
    return _finance("/portfolio/retirement-settings", request)
