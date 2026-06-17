from django.urls import path

from api.views import auth, finance

urlpatterns = [
    # ── Authentication ────────────────────────────────────────────────────────
    path("auth/register",   auth.register),
    path("auth/login",      auth.login),
    path("auth/refresh",    auth.refresh),
    path("auth/logout",     auth.logout),
    path("auth/me",         auth.me),

    # ── Investments ───────────────────────────────────────────────────────────
    path("investments",              finance.investments),
    path("investments/<uuid:id>",    finance.investment_detail),

    # ── Income sources ────────────────────────────────────────────────────────
    path("income",                   finance.income),
    path("income/<uuid:id>",         finance.income_detail),

    # ── Expenditures ──────────────────────────────────────────────────────────
    path("expenditures",             finance.expenditures),
    path("expenditures/<uuid:id>",   finance.expenditure_detail),

    # ── Portfolio ─────────────────────────────────────────────────────────────
    path("portfolio/overview",              finance.portfolio_overview),
    path("portfolio/retirement",            finance.portfolio_retirement),
    path("portfolio/retirement-settings",   finance.portfolio_retirement_settings),
]
