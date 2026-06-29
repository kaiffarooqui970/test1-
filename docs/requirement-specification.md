# Requirement Specification Document
## Personal Finance and Investment Management System

**Version:** 1.0  
**Date:** June 2026  
**Classification:** Pre-Masters Final Project  

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Functional Requirements](#2-functional-requirements)
3. [Non-Functional Requirements](#3-non-functional-requirements)
4. [System Requirements](#4-system-requirements)
5. [Design Constraints](#5-design-constraints)
6. [Assumptions and Dependencies](#6-assumptions-and-dependencies)
7. [UML Diagrams](#7-uml-diagrams)
8. [Conclusion](#8-conclusion)

---

## 1. Introduction

### 1.1 Project Overview

The Personal Finance and Investment Management System (PFIMS) is a distributed, web-based application designed to help early-career professionals actively track, manage, and project their personal finances and investment portfolios. The system is implemented as a microservices architecture, with each functional domain isolated into its own independently deployable service, all orchestrated via Docker Compose.

### 1.2 Scope

PFIMS covers the complete lifecycle of personal financial management for a single authenticated user: recording and monitoring investment holdings, tracking monthly income and expenditure, generating a live portfolio overview, and calculating a long-range retirement projection using actuarially sound compound-interest mathematics. The system does not interface with live market data feeds in its initial release; all return rates are entered and maintained by the user.

### 1.3 Objectives and Goals

| # | Objective |
|---|-----------|
| O1 | Provide a single, structured repository for all investment records, replacing ad-hoc spreadsheets. |
| O2 | Surface investment profit progress over time with a clear, timestamped history. |
| O3 | Track all monthly income sources and expenditure categories in one place. |
| O4 | Generate a consolidated portfolio overview: total invested, current value, asset-class allocation, and net cash position. |
| O5 | Project the exact nominal and inflation-adjusted retirement fund value at age 67 using compound-interest mathematics. |
| O6 | Protect all financial data behind JWT-based authentication with token refresh. |
| O7 | Demonstrate a production-ready distributed architecture deployable on any Docker-capable machine. |

### 1.4 AS-IS vs TO-BE

| Dimension | AS-IS (Manual Tracking) | TO-BE (PFIMS) |
|-----------|------------------------|---------------|
| **Investment records** | Spreadsheet rows, manually updated | Structured database records with full audit timestamps |
| **Profit tracking** | Manual subtraction, error-prone | Automatic progress calculation from purchase date and return rate |
| **Income / expenditure** | Separate spreadsheet tabs or paper notes | Categorised ledger with recurring-entry support |
| **Portfolio view** | Summed manually each month | Real-time aggregated overview with allocation breakdown |
| **Retirement projection** | Not performed (too complex manually) | Actuarial compound-interest formula with inflation adjustment, computed on demand |
| **Data security** | None (plain files) | JWT authentication, hashed passwords, containerised isolation |
| **Availability** | Local machine only | Any browser, any device on the network |

---

## 2. Functional Requirements

Functional requirements are organised by module. Each row is one atomic feature.

### 2.1 Module: Authentication (AUTH)

| Feature ID | Feature | Description |
|------------|---------|-------------|
| AUTH-01 | User Registration | A new user can create an account by supplying first name, last name, email address, date of birth, and a password. The password is hashed (bcrypt) before storage. |
| AUTH-02 | User Login | A registered user can authenticate with email and password. The system returns a short-lived JWT access token and a longer-lived refresh token. |
| AUTH-03 | Token Refresh | The client can exchange a valid refresh token for a new access token without re-entering credentials. |
| AUTH-04 | User Logout | The client discards both tokens; the refresh token is invalidated server-side. |
| AUTH-05 | View Profile | An authenticated user can retrieve their own profile (name, email, date of birth). |
| AUTH-06 | Password Security | Passwords must be at least 8 characters. Bcrypt work factor ≥ 12. |

### 2.2 Module: Investment Management (INV)

| Feature ID | Feature | Description |
|------------|---------|-------------|
| INV-01 | Add Investment | User records a new investment: asset name, asset type, amount invested, purchase date, and an expected annual return rate. |
| INV-02 | Edit Investment | User can update any field of an existing investment record, including updating the actual realised return rate after a position is closed. |
| INV-03 | Delete Investment | User can remove an investment record. Soft-delete is used to preserve history. |
| INV-04 | List Investments | User can view all investments, filterable by asset type and sortable by date or value. |
| INV-05 | View Investment Detail | User can view a single investment record with its full computed metrics. |
| INV-06 | Track Profit Progress | The system calculates the current theoretical value of each investment based on purchase date, amount invested, and expected return rate, displaying gain/loss in absolute and percentage terms. |
| INV-07 | Asset Type Classification | Investments are classified as one of: STOCK, BOND, CRYPTO, ETF, MUTUAL_FUND, REAL_ESTATE, or OTHER. |

### 2.3 Module: Income and Expenditure (LEDGER)

| Feature ID | Feature | Description |
|------------|---------|-------------|
| LEDGER-01 | Add Income Source | User records an income source with a name, amount, frequency (MONTHLY, WEEKLY, ANNUAL, ONE_TIME), and start date. |
| LEDGER-02 | Edit Income Source | User can update any field of an existing income record, including closing it by setting an end date. |
| LEDGER-03 | Delete Income Source | User can remove an income record. |
| LEDGER-04 | List Income Sources | User views all active and historical income sources. |
| LEDGER-05 | Add Expenditure | User records a spending entry with category, description, amount, date, and an optional recurring flag with frequency. |
| LEDGER-06 | Edit Expenditure | User can update any field of an existing expenditure record. |
| LEDGER-07 | Delete Expenditure | User can remove an expenditure record. |
| LEDGER-08 | List Expenditures | User views all expenditures, filterable by category, month, and amount range. |
| LEDGER-09 | Monthly Net Summary | The system computes total monthly income minus total monthly expenditure to produce a net cash flow figure. |

### 2.4 Module: Portfolio Overview (PORT)

| Feature ID | Feature | Description |
|------------|---------|-------------|
| PORT-01 | Total Invested | System sums all investment amounts across all holdings. |
| PORT-02 | Total Current Value | System sums the computed current value of all holdings based on their return rate and time held. |
| PORT-03 | Overall Return | System displays total gain/loss in absolute value and as a percentage of total amount invested. |
| PORT-04 | Asset Allocation Breakdown | System presents each asset type's share of the total portfolio as a percentage. |
| PORT-05 | Net Worth Snapshot | System combines total portfolio value with monthly net cash flow to produce an overall financial health indicator. |
| PORT-06 | Investment Count by Type | System reports the number of holdings per asset class. |

### 2.5 Module: Retirement Projection (RET)

| Feature ID | Feature | Description |
|------------|---------|-------------|
| RET-01 | Configure Retirement Settings | User sets their target retirement age (default 67), expected monthly contribution to the portfolio, expected annual portfolio return rate, and expected annual inflation rate. |
| RET-02 | Nominal Future Value | System computes the projected portfolio value at retirement age using the compound-interest formula: FV = P·(1+r)^n + PMT·[((1+r/12)^(12n) − 1) / (r/12)], where P = current portfolio value, r = annual return rate, n = years to retirement, PMT = monthly contribution. |
| RET-03 | Inflation-Adjusted Value | System deflates the nominal future value by the configured inflation rate over the projection period: Real FV = FV / (1 + i)^n, where i = annual inflation rate. |
| RET-04 | Years to Retirement | System derives years to retirement from the user's date of birth and configured retirement age. |
| RET-05 | Projection Summary Display | System presents: current age, retirement age, years remaining, nominal FV, real FV (today's purchasing power), and the monthly contribution used. |

---

## 3. Non-Functional Requirements

### 3.1 Performance

| ID | Requirement |
|----|-------------|
| PERF-01 | All API responses must complete within 500 ms under single-user load on the target hardware. |
| PERF-02 | The retirement projection must compute in under 100 ms (the formula is O(1); no iterative simulation). |
| PERF-03 | The frontend initial load (first contentful paint) must complete within 3 seconds on a local network. |

### 3.2 Usability

| ID | Requirement |
|----|-------------|
| USA-01 | The web interface must be navigable without a manual; all primary actions reachable within two clicks from the dashboard. |
| USA-02 | All monetary values must be displayed with two decimal places and a currency symbol (£ default, configurable). |
| USA-03 | All date inputs must use a date-picker component to prevent formatting errors. |
| USA-04 | Form validation errors must be displayed inline next to the relevant field. |

### 3.3 Reliability

| ID | Requirement |
|----|-------------|
| REL-01 | PostgreSQL data must survive a container restart; data volumes must be mounted externally. |
| REL-02 | All backend services must implement health-check endpoints (`GET /health`) so Docker Compose can detect and restart failed containers. |
| REL-03 | All database mutations must be wrapped in transactions; partial writes must not persist. |

### 3.4 Security

| ID | Requirement |
|----|-------------|
| SEC-01 | All inter-service and client-gateway communication must be authenticated; the finance service must not be directly accessible from the client. |
| SEC-02 | Passwords must never be stored in plain text; bcrypt with a minimum work factor of 12 must be used. |
| SEC-03 | JWT access tokens must expire in 15 minutes; refresh tokens in 7 days. |
| SEC-04 | All environment secrets (database passwords, JWT signing keys) must be supplied via environment variables, never hardcoded. |
| SEC-05 | The gateway must validate the JWT on every protected request before forwarding to a backend service. |
| SEC-06 | All API endpoints except `/api/auth/register` and `/api/auth/login` must require a valid access token. |

### 3.5 Scalability

| ID | Requirement |
|----|-------------|
| SCA-01 | Each microservice must be independently scalable by incrementing its `replicas` count in docker-compose without modifying other services. |
| SCA-02 | No session state must be stored in application memory; all state lives in PostgreSQL, allowing horizontal scaling. |

---

## 4. System Requirements

### 4.1 Hardware Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| RAM | 4 GB | 8 GB |
| CPU | 2-core x86-64 | 4-core x86-64 |
| Disk | 10 GB free | 20 GB free |
| Network | 100 Mbps LAN | 1 Gbps LAN |

*Note: All five containers run on a single Docker host for the development and demonstration deployment. The RAM figure accounts for the JVM overhead of the Spring Boot service (~512 MB) plus PostgreSQL, Django, FastAPI, and React dev server.*

### 4.2 Software Requirements

| Component | Requirement |
|-----------|-------------|
| Host OS | Linux, macOS, or Windows with WSL2 |
| Container Runtime | Docker Engine 24+ |
| Orchestration | Docker Compose v2.20+ |
| Database | PostgreSQL 16 |
| Java Runtime | JDK 21 (inside container) |
| Python Runtime | Python 3.11 (inside containers) |
| Node Runtime | Node.js 20 (inside container, for build) |

### 4.3 Network Requirements

| Requirement | Detail |
|-------------|--------|
| Internal network | All containers on a single Docker bridge network (`pfims_net`); backend services not exposed on the host |
| Exposed ports | Frontend: 4000, Gateway: 8080 |
| Internal ports | Auth: 8001, Finance: 8002, PostgreSQL: 5432 (internal only) |
| CORS | Gateway configured to accept requests from `http://localhost:4000` |

---

## 5. Design Constraints

| Constraint | Detail |
|------------|--------|
| **Frontend language** | TypeScript with React (Vite build toolchain) — mandated by brief |
| **Gateway language** | Python with Django REST Framework — chosen over GraphQL because the application's data shapes are fixed and well-defined; REST resource naming maps directly to the domain model (investments, income, expenditures), reducing complexity without sacrificing capability |
| **Auth service language** | Python with FastAPI — lightweight ASGI framework suited to a single-purpose token service |
| **Finance service language** | Java 21 with Spring Boot 3 — chosen over C++/Crow for its `BigDecimal` exact-decimal arithmetic (essential for compound-interest correctness over 40-year projections) and mature PostgreSQL/JPA integration |
| **Database** | PostgreSQL 16 — mandated by brief |
| **Deployment** | Docker + Docker Compose — mandated by brief; no Kubernetes in scope |
| **Language count** | Three distinct languages used: TypeScript, Python, Java — satisfies the ≥ 3 language requirement |
| **Inter-service protocol** | HTTP/JSON over the internal Docker network; services discover each other by container name |
| **Authentication mechanism** | JWT (HS256) issued by the Auth service using a shared secret key; verified by the Gateway on every protected request |

---

## 6. Assumptions and Dependencies

### 6.1 Assumptions

| # | Assumption |
|---|-----------|
| A1 | The system is used by a single authenticated user per account; multi-tenancy is handled by scoping all queries to the authenticated user's ID. |
| A2 | All monetary amounts are stored in a single currency (GBP by default); currency conversion is out of scope. |
| A3 | Return rates entered by the user are annualised nominal rates (not real rates); the system applies them as-is. |
| A4 | The user's date of birth is accurate; the retirement projection uses it to calculate years remaining. |
| A5 | The deployment environment has internet access during the Docker build phase (to pull base images and install dependencies). |
| A6 | All five containers run on a single host machine for the demonstration deployment; a production multi-host deployment would require an orchestrator such as Kubernetes. |
| A7 | The initial user base is one person (the primary user). The architecture supports growth to hundreds of users on the same single-host deployment before horizontal scaling would be needed. |

### 6.2 Third-Party Libraries and Dependencies

| Service | Library / Framework | Purpose |
|---------|-------------------|---------|
| Frontend | React 18, React Router 6, Axios, Recharts, Tailwind CSS | UI rendering, routing, HTTP client, charting, styling |
| Frontend | Vite 5 | Build toolchain and dev server |
| Gateway | Django 4.2, Django REST Framework 3.15 | API framework and serialisation |
| Gateway | python-jose, passlib | JWT validation |
| Gateway | httpx | Async HTTP proxy requests to backend services |
| Auth | FastAPI 0.110, Uvicorn | ASGI web framework and server |
| Auth | python-jose | JWT generation and signing |
| Auth | passlib[bcrypt] | Password hashing |
| Auth | SQLAlchemy 2.0, asyncpg | ORM and async PostgreSQL driver |
| Auth | Alembic | Database migrations |
| Finance | Spring Boot 3.2 (Web, Data JPA, Validation) | Web framework, ORM, input validation |
| Finance | PostgreSQL JDBC driver | Database connectivity |
| Finance | Flyway | Database migrations |
| Finance | JUnit 5, Mockito | Unit and integration testing |
| Auth | pytest, httpx | Unit and integration testing |
| Database | PostgreSQL 16 official Docker image | Relational persistence |

### 6.3 Expected User-Base Growth

The initial deployment targets a single user. The stateless JWT design and the absence of in-memory session state mean that each service can be horizontally scaled by increasing Docker Compose `replicas` and adding a load balancer (e.g., nginx upstream block) in front of the gateway. PostgreSQL connection pooling (PgBouncer) would be added at the 50+ concurrent user threshold. No architectural changes are required to reach that scale.

---

## 7. UML Diagrams

> **Rendering note:** All diagrams below are written in PlantUML syntax. Paste any block into [https://www.plantuml.com/plantuml/uml/](https://www.plantuml.com/plantuml/uml/) or the PlantUML plugin in Draw.io to render.

---

### 7.1 Use Case Diagram

**Description:** This diagram shows every interaction the authenticated user (the early-career professional) can perform with the system. Three system actors represent the three backend service boundaries the user's actions eventually reach. The gateway is implicit — it mediates all interactions but is not a use-case actor.

```plantuml
@startuml PFIMS_UseCaseDiagram
left to right direction
skinparam packageStyle rectangle
skinparam actorStyle awesome

actor "Young Professional\n(User)" as User

rectangle "PFIMS System" {

  package "Authentication" {
    usecase "Register Account" as UC_Register
    usecase "Login" as UC_Login
    usecase "Logout" as UC_Logout
    usecase "Refresh Token" as UC_Refresh
    usecase "View Profile" as UC_Profile
  }

  package "Investment Management" {
    usecase "Add Investment" as UC_AddInv
    usecase "Edit Investment" as UC_EditInv
    usecase "Delete Investment" as UC_DelInv
    usecase "List Investments" as UC_ListInv
    usecase "Track Profit Progress" as UC_ProfitTrack
  }

  package "Income & Expenditure" {
    usecase "Add Income Source" as UC_AddIncome
    usecase "Edit / Delete Income" as UC_ManageIncome
    usecase "Add Expenditure" as UC_AddExp
    usecase "Edit / Delete Expenditure" as UC_ManageExp
    usecase "View Monthly Net Cash Flow" as UC_NetCash
  }

  package "Portfolio Overview" {
    usecase "View Portfolio Summary" as UC_Portfolio
    usecase "View Asset Allocation" as UC_Allocation
  }

  package "Retirement Projection" {
    usecase "Configure Retirement Settings" as UC_RetSettings
    usecase "View Retirement Projection" as UC_RetProjection
  }
}

User --> UC_Register
User --> UC_Login
User --> UC_Logout
User --> UC_Refresh
User --> UC_Profile

User --> UC_AddInv
User --> UC_EditInv
User --> UC_DelInv
User --> UC_ListInv
UC_ListInv .> UC_ProfitTrack : <<include>>

User --> UC_AddIncome
User --> UC_ManageIncome
User --> UC_AddExp
User --> UC_ManageExp
User --> UC_NetCash

User --> UC_Portfolio
UC_Portfolio .> UC_Allocation : <<include>>

User --> UC_RetSettings
User --> UC_RetProjection
UC_RetProjection .> UC_RetSettings : <<include>>

note right of UC_RetProjection
  Uses compound-interest formula:
  FV = P(1+r)^n + PMT·[((1+r/12)^12n - 1)/(r/12)]
  Real FV = FV / (1+i)^n
end note

@enduml
```

---

### 7.2 Sequence Diagram — User Login

**Description:** This diagram traces the complete login flow from the user submitting credentials in the browser through every service boundary, down to the database, and back. It highlights the gateway's role as the sole entry point and the Auth service's responsibility for token issuance.

```plantuml
@startuml PFIMS_Sequence_Login
skinparam sequenceMessageAlign center
skinparam responseMessageBelowArrow true

actor "User" as U
participant "React Frontend\n:4000" as FE
participant "Gateway\n(Django REST)\n:8000" as GW
participant "Auth Service\n(FastAPI)\n:8001" as AUTH
database "PostgreSQL\n:5432" as DB

U -> FE : Enter email + password\nclick Login
activate FE

FE -> GW : POST /api/auth/login\n{ email, password }
activate GW

GW -> AUTH : POST http://auth:8001/auth/login\n{ email, password }
activate AUTH

AUTH -> DB : SELECT * FROM users\nWHERE email = ?
activate DB
DB --> AUTH : user record\n(id, email, password_hash, dob)
deactivate DB

AUTH -> AUTH : bcrypt.verify(\n  password, password_hash\n)

alt Password valid
  AUTH -> AUTH : generate access_token\n(JWT, exp: 15 min)\ngenerate refresh_token\n(JWT, exp: 7 days)
  AUTH -> DB : UPDATE users SET\nlast_login = NOW()
  activate DB
  DB --> AUTH : OK
  deactivate DB
  AUTH --> GW : 200 OK\n{ access_token, refresh_token, user }
  deactivate AUTH

  GW --> FE : 200 OK\n{ access_token, refresh_token, user }
  deactivate GW

  FE -> FE : Store tokens in\nmemory / httpOnly cookie
  FE --> U : Redirect to Dashboard

else Password invalid
  AUTH --> GW : 401 Unauthorised\n{ detail: "Invalid credentials" }
  GW --> FE : 401 Unauthorised
  FE --> U : Show error message\n"Invalid email or password"
end

deactivate FE
@enduml
```

---

### 7.3 Sequence Diagram — Add Investment

**Description:** This diagram shows the authenticated investment creation flow. It demonstrates the gateway's JWT validation responsibility and the finance service's data ownership. Note that the finance service never communicates directly with the auth service at runtime — the gateway has already extracted the user ID from the validated JWT before forwarding the request.

```plantuml
@startuml PFIMS_Sequence_AddInvestment
skinparam sequenceMessageAlign center
skinparam responseMessageBelowArrow true

actor "User" as U
participant "React Frontend\n:4000" as FE
participant "Gateway\n(Django REST)\n:8000" as GW
participant "Finance Service\n(Spring Boot)\n:8002" as FIN
database "PostgreSQL\n:5432" as DB

U -> FE : Fill investment form\n(name, type, amount,\ndate, return rate)\nclick Save
activate FE

FE -> GW : POST /api/investments\nAuthorization: Bearer <access_token>\n{ asset_name, asset_type, amount_invested,\n  purchase_date, expected_return_rate }
activate GW

GW -> GW : Validate JWT signature\nExtract user_id claim\nCheck token expiry

alt Token invalid or expired
  GW --> FE : 401 Unauthorised
  FE --> U : Redirect to Login
end

GW -> FIN : POST http://finance:8002/investments\nX-User-Id: <user_id>\n{ asset_name, asset_type, amount_invested,\n  purchase_date, expected_return_rate }
activate FIN

FIN -> FIN : Validate request body\n(non-null, amount > 0,\nvalid asset_type enum)

alt Validation fails
  FIN --> GW : 400 Bad Request\n{ errors: [...] }
  GW --> FE : 400 Bad Request
  FE --> U : Show inline field errors
end

FIN -> DB : INSERT INTO investments\n(id, user_id, asset_name, ...)\nVALUES (gen_random_uuid(), ?, ?, ...)
activate DB
DB --> FIN : investment row
deactivate DB

FIN -> FIN : Compute initial current_value\n= amount_invested (no time elapsed yet)

FIN --> GW : 201 Created\n{ id, asset_name, asset_type,\n  amount_invested, purchase_date,\n  expected_return_rate, current_value,\n  created_at }
deactivate FIN

GW --> FE : 201 Created\n{ investment }
deactivate GW

FE -> FE : Append investment\nto local state list
FE --> U : Show success toast\n"Investment recorded"

deactivate FE
@enduml
```

---

### 7.4 Sequence Diagram — Retirement Projection

**Description:** This diagram covers the retirement projection request, which is the most computationally interesting flow. It shows how the finance service pulls live portfolio data and applies the compound-interest formula in a single synchronous call.

```plantuml
@startuml PFIMS_Sequence_RetirementProjection
skinparam sequenceMessageAlign center
skinparam responseMessageBelowArrow true

actor "User" as U
participant "React Frontend\n:4000" as FE
participant "Gateway\n(Django REST)\n:8000" as GW
participant "Finance Service\n(Spring Boot)\n:8002" as FIN
database "PostgreSQL\n:5432" as DB

U -> FE : Navigate to\nRetirement Projection page
activate FE

FE -> GW : GET /api/portfolio/retirement\nAuthorization: Bearer <access_token>
activate GW

GW -> GW : Validate JWT\nExtract user_id, date_of_birth

GW -> FIN : GET http://finance:8002/portfolio/retirement\nX-User-Id: <user_id>\nX-Date-Of-Birth: <dob>
activate FIN

FIN -> DB : SELECT SUM(current_value)\nFROM investments\nWHERE user_id = ?
activate DB
DB --> FIN : current_portfolio_value (P)
deactivate DB

FIN -> DB : SELECT * FROM retirement_settings\nWHERE user_id = ?
activate DB
DB --> FIN : { retirement_age, monthly_contribution,\n  expected_annual_return, inflation_rate }
deactivate DB

FIN -> FIN : years_to_retirement = retirement_age - current_age\nr_monthly = annual_return / 12\nn_months = years_to_retirement * 12\n\nNominal FV =\n  P * (1 + annual_return)^years\n  + PMT * [((1 + r_monthly)^n_months - 1)\n           / r_monthly]\n\nReal FV =\n  Nominal_FV / (1 + inflation)^years

FIN --> GW : 200 OK\n{ current_age, retirement_age,\n  years_remaining, current_portfolio_value,\n  monthly_contribution, expected_return_rate,\n  inflation_rate, nominal_future_value,\n  real_future_value }
deactivate FIN

GW --> FE : 200 OK\n{ projection }
deactivate GW

FE -> FE : Render projection card\nwith nominal + real values
FE --> U : Display retirement\nprojection dashboard

deactivate FE
@enduml
```

---

### 7.5 Class Diagram

**Description:** This diagram represents the domain model shared across the system. The left cluster shows the persistent entities owned by the Finance service (with the User entity shared with Auth). The right cluster shows the two computed value objects that are never persisted — they are assembled on-the-fly from the entity data and returned in API responses. Relationships show ownership: one User has many Investments, many IncomeSources, and many Expenditures, and exactly one RetirementSettings record.

```plantuml
@startuml PFIMS_ClassDiagram
skinparam classAttributeIconSize 0
skinparam classFontSize 13

package "Persistent Entities" {

  class User {
    - id : UUID
    - email : String
    - passwordHash : String
    - firstName : String
    - lastName : String
    - dateOfBirth : LocalDate
    - createdAt : Instant
    + getAge() : int
  }

  class Investment {
    - id : UUID
    - userId : UUID
    - assetName : String
    - assetType : AssetType
    - amountInvested : BigDecimal
    - purchaseDate : LocalDate
    - expectedReturnRate : BigDecimal
    - actualReturnRate : BigDecimal
    - currentValue : BigDecimal
    - notes : String
    - deleted : boolean
    - createdAt : Instant
    - updatedAt : Instant
    + computeCurrentValue() : BigDecimal
    + gainLossAbsolute() : BigDecimal
    + gainLossPercent() : BigDecimal
  }

  enum AssetType {
    STOCK
    BOND
    CRYPTO
    ETF
    MUTUAL_FUND
    REAL_ESTATE
    OTHER
  }

  class IncomeSource {
    - id : UUID
    - userId : UUID
    - sourceName : String
    - amount : BigDecimal
    - frequency : Frequency
    - startDate : LocalDate
    - endDate : LocalDate
    - createdAt : Instant
    + monthlyEquivalent() : BigDecimal
  }

  class Expenditure {
    - id : UUID
    - userId : UUID
    - category : String
    - description : String
    - amount : BigDecimal
    - date : LocalDate
    - isRecurring : boolean
    - frequency : Frequency
    - createdAt : Instant
  }

  enum Frequency {
    MONTHLY
    WEEKLY
    ANNUAL
    ONE_TIME
  }

  class RetirementSettings {
    - id : UUID
    - userId : UUID
    - retirementAge : int
    - monthlyContribution : BigDecimal
    - expectedAnnualReturn : BigDecimal
    - expectedInflationRate : BigDecimal
    - updatedAt : Instant
  }
}

package "Computed Value Objects\n(never persisted)" {

  class PortfolioOverview {
    + totalInvested : BigDecimal
    + totalCurrentValue : BigDecimal
    + totalGainLoss : BigDecimal
    + totalGainLossPercent : BigDecimal
    + allocationByType : Map<AssetType, BigDecimal>
    + investmentCountByType : Map<AssetType, Integer>
    + monthlyNetCashFlow : BigDecimal
  }

  class RetirementProjection {
    + currentAge : int
    + retirementAge : int
    + yearsRemaining : int
    + currentPortfolioValue : BigDecimal
    + monthlyContribution : BigDecimal
    + expectedAnnualReturn : BigDecimal
    + inflationRate : BigDecimal
    + nominalFutureValue : BigDecimal
    + realFutureValue : BigDecimal
  }
}

User "1" -- "0..*" Investment : owns >
User "1" -- "0..*" IncomeSource : owns >
User "1" -- "0..*" Expenditure : owns >
User "1" -- "0..1" RetirementSettings : configures >

Investment --> AssetType : classified as
IncomeSource --> Frequency : recurs at
Expenditure --> Frequency : recurs at

PortfolioOverview ..> Investment : aggregates
PortfolioOverview ..> IncomeSource : aggregates
PortfolioOverview ..> Expenditure : aggregates

RetirementProjection ..> RetirementSettings : uses
RetirementProjection ..> Investment : uses current value of

@enduml
```

---

## 8. Conclusion

### 8.1 Anticipated Implementation Challenges

| # | Challenge | Mitigation |
|---|-----------|-----------|
| C1 | **JWT validation duplication.** Both the gateway (Python) and optionally the finance service (Java) need to validate JWTs. Implementing this consistently across languages is error-prone. | The gateway is the single validation point. The finance service trusts the `X-User-Id` header injected by the gateway after validation. The finance service is not exposed externally, so this trust is safe within the Docker network. |
| C2 | **BigDecimal precision in compound-interest over 40 years.** Floating-point arithmetic accumulates error; a 0.001% drift compounds to a meaningful figure over four decades. | Java's `BigDecimal` with `MathContext.DECIMAL128` (34 significant digits) is used throughout the Finance service. No `double` arithmetic touches monetary or rate values. |
| C3 | **Cross-origin requests (CORS).** The React frontend at port 4000 calls the Django gateway at port 8080; browsers block cross-origin requests by default. | Django's `django-cors-headers` package is configured on the gateway to allow `http://localhost:4000` in development; in production the gateway and frontend share a domain via a reverse proxy. |
| C4 | **Container startup ordering.** The Finance and Auth services must not start before PostgreSQL is ready to accept connections; Docker Compose's `depends_on` alone does not guarantee readiness. | Each backend service uses a wait-for-postgres loop (via a lightweight `pg_isready` health check in the Dockerfile entrypoint) and Docker Compose `healthcheck` + `depends_on: condition: service_healthy`. |
| C5 | **Database schema ownership.** Both the Auth service and Finance service share one PostgreSQL instance but must own separate tables without coupling their migration histories. | Each service runs its own migration tool (Alembic for Auth, Flyway for Finance) against the same database but in a defined order (Auth migrations first, Finance migrations second), with schema separation enforced at the application layer via `user_id` scoping. |
| C6 | **React state management across services.** Financial data comes from multiple gateway endpoints; keeping the UI in sync after a mutation (e.g., adding an investment updates both the investment list and the portfolio overview) requires careful cache invalidation. | React Query (TanStack Query) is used for server-state management; each mutation explicitly invalidates the relevant query keys, triggering a background refetch of affected views. |

### 8.2 Summary

PFIMS addresses a real and immediate need: replacing error-prone manual spreadsheet tracking with a structured, secure, distributed system. The microservices architecture demonstrates separation of concerns at the service level, with each tier independently deployable and testable. The compound-interest retirement projection provides genuine financial utility beyond simple CRUD. The system is designed to run reliably on a developer laptop for demonstration while remaining structurally sound for future production deployment.
