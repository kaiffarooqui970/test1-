<div align="center">

# 💰 Meridian Finance

### Personal Finance & Investment Management System

**A production-grade distributed microservices application for tracking investments, managing cash flow, and projecting retirement wealth.**

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)

</div>

---

## What is Meridian Finance?

Meridian Finance is a **5-service microservices system** that gives you a single dashboard to:

- 📈 **Track investments** across stocks, ETFs, crypto, bonds, and real estate — with live compound-interest valuation
- 💷 **Log income** from multiple sources at different frequencies (monthly, weekly, annual)
- 🧾 **Monitor expenditure** and see your real monthly net cash flow
- 🥧 **Visualise** your portfolio allocation with an interactive pie chart
- 🏖️ **Project retirement wealth** using a compound-interest model adjustable for inflation

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                         Host Machine                              │
│                                                                    │
│  Browser ──:4000──► Frontend (React / nginx)                     │
│                            │                                       │
│                     :8080  │  API requests                        │
│                            ▼                                       │
│                    ┌─────────────┐                                │
│                    │   Gateway   │  Django · JWT validation       │
│                    │  (Python)   │  Request proxying              │
│                    └──────┬──────┘                                │
│                           │  Docker internal network              │
│              ┌────────────┴────────────┐                         │
│              ▼                         ▼                          │
│     ┌──────────────┐        ┌──────────────────┐                 │
│     │ Auth Service │        │ Finance Service  │                 │
│     │  (FastAPI)   │        │  (Spring Boot)   │                 │
│     │              │        │                  │                 │
│     │ • Register   │        │ • Investments    │                 │
│     │ • Login      │        │ • Income         │                 │
│     │ • JWT Issue  │        │ • Expenditure    │                 │
│     │ • Refresh    │        │ • Portfolio      │                 │
│     └──────┬───────┘        │ • Retirement     │                 │
│            │                └────────┬─────────┘                 │
│            └──────────┬─────────────┘                            │
│                       ▼ :5432                                     │
│                  PostgreSQL 16                                    │
│                                                                    │
└──────────────────────────────────────────────────────────────────┘
  Exposed to host: :4000 (frontend)  :8080 (gateway)
  Internal only:   auth-service · finance-service · postgres
```

---

## Tech Stack

| Layer | Language | Framework | Notes |
|-------|----------|-----------|-------|
| Frontend | **TypeScript** | React 18 + Vite | Tailwind CSS, Recharts, React Router v6 |
| Auth Service | **Python** | FastAPI + SQLAlchemy async | bcrypt, JWT, Alembic migrations |
| Finance Service | **Java** | Spring Boot 3.2 | JPA, Flyway, BigDecimal math |
| Gateway | **Python** | Django 5 + DRF | JWT middleware, httpx proxying |
| Database | SQL | PostgreSQL 16 | Single instance, two independent schemas |
| Container | — | Docker Compose | Full orchestration with health checks |

> Three distinct programming languages — **TypeScript**, **Python**, **Java**

---

## Features

### 🔐 Security-First Authentication
- **bcrypt** password hashing (work factor 12)
- **JWT HS256** access tokens (15 min) + refresh tokens (7 days)
- Refresh tokens stored as **SHA-256 hash only** — raw token never persisted
- Timing-safe login (prevents email enumeration)
- `X-User-Id` header injected by gateway — never trusted from the client

### 📊 Investment Tracker
- Add holdings: Stocks, ETFs, Bonds, Crypto, Mutual Funds, Real Estate
- **Live compound-interest valuation** from purchase date to today
- Per-holding gain/loss in absolute £ and percentage
- Filter by asset type

### 💷 Cash Flow Monitor
- Multiple income sources with frequency conversion (weekly/monthly/annual → monthly equivalent)
- Expenditure log with recurring/one-off categorisation
- **Real-time net monthly cash flow** calculation

### 🏖️ Retirement Projection Engine
```
r_m = annualRate / 12
FV  = Portfolio × (1 + r_m)^N  +  MonthlyContribution × [(1 + r_m)^N − 1] / r_m
Real FV = FV / (1 + inflation)^years
```
All arithmetic uses **BigDecimal** (34 significant digits) — no floating-point drift over 40-year projections.

---

## Quick Start

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) ≥ 4.x
- `make`

### Run in 3 steps

```bash
# 1. Clone the repo
git clone https://github.com/kaiffarooqui970/meridian-finance.git
cd meridian-finance

# 2. Create your environment file
cp .env.example .env
# Edit .env with your own secrets (see Configuration section)

# 3. Launch all 5 containers
make up
```

Wait ~3 minutes for the JVM to start. Then open **http://localhost:4000**.

### Useful commands

```bash
make up          # Build images and start all containers (detached)
make down        # Stop all containers
make logs        # Follow logs for all services
make ps          # Show container status and health
make clean       # Stop containers and wipe the database volume
```

---

## Project Structure

```
meridian-finance/
├── docker-compose.yml          # Full 5-service stack
├── Makefile
├── .env.example                # Safe config template
├── smoke_test.sh               # 28-assertion integration test
│
├── database/
│   └── init/01_extensions.sql
│
├── auth-service/               # Python · FastAPI
│   ├── app/
│   │   ├── routers/auth.py     # 5 endpoints
│   │   ├── security.py         # bcrypt + JWT
│   │   └── models.py
│   ├── alembic/                # DB migrations
│   └── tests/                  # 32 tests (unit + integration)
│
├── finance-service/            # Java · Spring Boot
│   └── src/main/java/com/pfims/finance/
│       ├── controller/         # 4 controllers
│       ├── service/
│       │   └── RetirementCalculator.java   # Pure math, no Spring
│       └── db/migration/       # Flyway V1–V4
│
├── gateway/                    # Python · Django
│   └── api/
│       ├── middleware.py       # JWT validation + header injection
│       ├── proxy.py            # httpx forwarding
│       └── views/              # 14 route handlers
│
└── frontend/                   # TypeScript · React
    └── src/
        ├── api/                # Axios modules + interceptors
        ├── context/AuthContext.tsx
        └── pages/              # Dashboard, Investments, Income, Expenditure, Retirement
```

---

## API Reference

All endpoints are served through the gateway at `http://localhost:8080`.

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Create account, receive tokens |
| POST | `/api/auth/login` | — | Login, receive tokens |
| POST | `/api/auth/refresh` | — | Exchange refresh token for new access token |
| POST | `/api/auth/logout` | — | Revoke refresh token |
| GET | `/api/auth/me` | 🔒 | Get current user profile |

### Investments

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/investments` | List holdings (`?type=ETF` to filter) |
| POST | `/api/investments` | Add new investment |
| GET | `/api/investments/{id}` | Get single investment |
| PUT | `/api/investments/{id}` | Update investment |
| DELETE | `/api/investments/{id}` | Soft delete |

### Income, Expenditure, Portfolio

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/income` | List / create income sources |
| PUT/DELETE | `/api/income/{id}` | Update / delete |
| GET/POST | `/api/expenditures` | List / create expenditures |
| PUT/DELETE | `/api/expenditures/{id}` | Update / delete |
| GET | `/api/portfolio/overview` | Dashboard metrics + allocation |
| GET | `/api/portfolio/retirement` | Retirement projection |
| GET/PUT | `/api/portfolio/retirement-settings` | Configure projection assumptions |

---

## Configuration

Copy `.env.example` to `.env` and set:

```bash
# Database
POSTGRES_PASSWORD=your_secure_password

# JWT — must be 32+ characters
JWT_SECRET_KEY=your-super-secret-key-replace-this

# Django
DJANGO_SECRET_KEY=your-django-secret-key

# Ports (optional overrides)
VITE_API_BASE_URL=http://localhost:8080/api
CORS_ALLOWED_ORIGINS=http://localhost:4000
```

---

## Running Tests

```bash
# Finance Service — 20 unit tests (no containers needed)
cd finance-service && mvn test

# Auth Service — 32 unit + integration tests
docker compose exec auth-service pytest -v

# Full integration smoke test (all services must be running)
./smoke_test.sh
```

---

## Security Architecture

```
Internet
    │
    ▼ (port 8080)
Gateway ── validates JWT at the perimeter
    │       injects X-User-Id (never accepted from client)
    │       injects X-Date-Of-Birth from JWT dob claim
    ▼
pfims_net (Docker bridge — unreachable from host)
    ├── Auth Service   (trusts: credentials in request body only)
    └── Finance Service (trusts: X-User-Id header from Gateway only)
```

| Threat | Mitigation |
|--------|-----------|
| Password brute-force | bcrypt work factor 12 (~250ms/attempt) |
| Email enumeration | `verify_password` always called regardless of email existence |
| Refresh token theft | Only SHA-256 hash stored; raw token issued once |
| Cross-user data access | `user_id` extracted from JWT, never from request body |
| Direct backend access | Backend containers not exposed outside Docker network |

---

## Screenshots

> Register → Dashboard → Investments → Retirement

| Login | Dashboard |
|-------|-----------|
| Clean sign-in with form validation | Portfolio metrics, allocation pie chart, net cash flow |

---

<div align="center">

Built with ❤️ as a distributed systems final project · Three languages · Five services · One codebase

</div>
