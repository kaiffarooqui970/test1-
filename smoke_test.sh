#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# PFIMS — Phase 7 integration smoke test
#
# Prerequisites: all five containers are running and healthy
#   make up          (or: docker compose up -d)
#
# Usage:
#   chmod +x smoke_test.sh
#   ./smoke_test.sh
#
# Each section prints ✓ on success and exits immediately on first failure.
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

GW="http://localhost:8080"
GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'; NC='\033[0m'

pass()    { printf "${GREEN}✓${NC} %s\n" "$1"; }
fail()    { printf "${RED}✗${NC} %s\n"  "$1"; exit 1; }
section() { printf "\n${YELLOW}── %s ──${NC}\n" "$1"; }
json()    { python3 -c "import json,sys; d=json.load(sys.stdin); print($1)"; }

# unique email so re-runs don't hit a 409
EMAIL="smoke.$(date +%s)@pfims.test"

# ── 0. Health checks ──────────────────────────────────────────────────────────
section "Health checks"

curl -sf "http://localhost:8001/health"           > /dev/null || fail "Auth service unreachable"
pass "Auth service (FastAPI :8001)"

curl -sf "http://localhost:8002/actuator/health"  > /dev/null || fail "Finance service unreachable"
pass "Finance service (Spring Boot :8002)"

curl -sf "$GW/health"                             > /dev/null || fail "Gateway unreachable"
pass "Gateway (Django :8000)"

# ── 1. Registration ───────────────────────────────────────────────────────────
section "Registration"

REG=$(curl -sf -X POST "$GW/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$EMAIL\",
    \"password\": \"Smoke1234!\",
    \"first_name\": \"Smoke\",
    \"last_name\": \"Test\",
    \"date_of_birth\": \"1995-06-15\"
  }")

ACCESS=$(echo "$REG" | json "d['access_token']")
REFRESH=$(echo "$REG" | json "d['refresh_token']")
[[ -n "$ACCESS"  ]] || fail "No access token in register response"
[[ -n "$REFRESH" ]] || fail "No refresh token in register response"
pass "Registered $EMAIL"
pass "Access + refresh tokens issued"

# Duplicate email → 409
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$GW/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"x\",\"first_name\":\"x\",\"last_name\":\"x\",\"date_of_birth\":\"1990-01-01\"}")
[[ "$STATUS" == "409" ]] || fail "Expected 409 on duplicate email, got $STATUS"
pass "Duplicate email → 409 Conflict"

# ── 2. Login ──────────────────────────────────────────────────────────────────
section "Login"

LOGIN=$(curl -sf -X POST "$GW/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"Smoke1234!\"}")
A2=$(echo "$LOGIN" | json "d['access_token']")
[[ -n "$A2" ]] || fail "No access token from login"
pass "Login returns access token"

WRONG_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$GW/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"wrongpassword\"}")
[[ "$WRONG_STATUS" == "401" ]] || fail "Expected 401 on wrong password, got $WRONG_STATUS"
pass "Wrong password → 401"

# ── 3. /auth/me ───────────────────────────────────────────────────────────────
section "/auth/me"

ME=$(curl -sf "$GW/api/auth/me" -H "Authorization: Bearer $ACCESS")
GOT_EMAIL=$(echo "$ME" | json "d['email']")
[[ "$GOT_EMAIL" == "$EMAIL" ]] || fail "Expected $EMAIL, got $GOT_EMAIL"
pass "/me returns correct user"

UNAUTH=$(curl -s -o /dev/null -w "%{http_code}" "$GW/api/auth/me")
[[ "$UNAUTH" == "401" ]] || fail "Expected 401 without token, got $UNAUTH"
pass "Unauthenticated request → 401"

# ── 4. Investments ────────────────────────────────────────────────────────────
section "Investments"

INV=$(curl -sf -X POST "$GW/api/investments" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{
    "assetName":          "Vanguard FTSE All-World ETF",
    "assetType":          "ETF",
    "amountInvested":     10000.00,
    "purchaseDate":       "2022-01-01",
    "expectedReturnRate": 0.07,
    "actualReturnRate":   null,
    "notes":              "Core passive holding"
  }')
INV_ID=$(echo "$INV" | json "d['id']")
[[ -n "$INV_ID" ]] || fail "No investment id"
pass "Created investment $INV_ID"

# Current value should be > amount invested (2+ years at 7%)
CURR_VAL=$(echo "$INV" | json "d['currentValue']")
python3 -c "assert float('$CURR_VAL') > 10000, f'Expected currentValue > 10000, got {$CURR_VAL}'" \
  || fail "currentValue not growing"
pass "currentValue=$CURR_VAL (compound growth applied)"

# Add a second investment for type filter test
STOCK_INV=$(curl -sf -X POST "$GW/api/investments" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{
    "assetName":"Apple Inc","assetType":"STOCK",
    "amountInvested":2000.00,"purchaseDate":"2023-06-01",
    "expectedReturnRate":0.10,"actualReturnRate":null,"notes":null
  }')
STOCK_ID=$(echo "$STOCK_INV" | json "d['id']")
pass "Created second investment (STOCK) $STOCK_ID"

# List all
ALL=$(curl -sf "$GW/api/investments" -H "Authorization: Bearer $ACCESS")
COUNT=$(echo "$ALL" | json "len(d)")
[[ "$COUNT" == "2" ]] || fail "Expected 2 investments, got $COUNT"
pass "List all: $COUNT investments"

# Filter by type
STOCKS=$(curl -sf "$GW/api/investments?type=STOCK" -H "Authorization: Bearer $ACCESS")
SCOUNT=$(echo "$STOCKS" | json "len(d)")
[[ "$SCOUNT" == "1" ]] || fail "Expected 1 STOCK investment, got $SCOUNT"
pass "Filter ?type=STOCK → $SCOUNT result"

# Update
UPD=$(curl -sf -X PUT "$GW/api/investments/$INV_ID" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{
    "assetName":          "Vanguard FTSE All-World ETF (updated)",
    "assetType":          "ETF",
    "amountInvested":     12000.00,
    "purchaseDate":       "2022-01-01",
    "expectedReturnRate": 0.07,
    "actualReturnRate":   null,
    "notes":              null
  }')
UPD_NAME=$(echo "$UPD" | json "d['assetName']")
[[ "$UPD_NAME" == "Vanguard FTSE All-World ETF (updated)" ]] || fail "Update didn't persist"
pass "Investment updated"

# ── 5. Income ─────────────────────────────────────────────────────────────────
section "Income"

INC=$(curl -sf -X POST "$GW/api/income" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{
    "sourceName":"Graduate Salary","amount":3500.00,
    "frequency":"MONTHLY","startDate":"2024-09-01","endDate":null
  }')
INC_ID=$(echo "$INC" | json "d['id']")
ME_EQ=$(echo "$INC" | json "d['monthlyEquivalent']")
[[ -n "$INC_ID" ]] || fail "No income id"
pass "Created income source $INC_ID (monthlyEquivalent=$ME_EQ)"

# ── 6. Expenditures ───────────────────────────────────────────────────────────
section "Expenditures"

EXP=$(curl -sf -X POST "$GW/api/expenditures" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{
    "category":"Rent","description":"Monthly flat",
    "amount":1100.00,"date":"2026-06-01",
    "recurring":true,"frequency":"MONTHLY"
  }')
EXP_ID=$(echo "$EXP" | json "d['id']")
[[ -n "$EXP_ID" ]] || fail "No expenditure id"
pass "Created recurring expenditure $EXP_ID"

# Frequency consistency: recurring=false but frequency set → should fail
BAD_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$GW/api/expenditures" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{"category":"X","amount":1,"date":"2026-06-01","recurring":false,"frequency":"MONTHLY"}')
[[ "$BAD_STATUS" == "400" ]] || fail "Expected 400 for invalid frequency combo, got $BAD_STATUS"
pass "Frequency consistency enforced → 400"

# ── 7. Portfolio overview ─────────────────────────────────────────────────────
section "Portfolio overview"

OV=$(curl -sf "$GW/api/portfolio/overview" -H "Authorization: Bearer $ACCESS")
TOTAL_INV=$(echo "$OV"  | json "d['totalInvested']")
TOTAL_VAL=$(echo "$OV"  | json "d['totalCurrentValue']")
NET_FLOW=$(echo "$OV"   | json "d['monthlyNetCashFlow']")
ALLOC=$(echo "$OV"      | json "list(d['allocationByType'].keys())")

python3 -c "assert float('$TOTAL_INV') > 0"  || fail "totalInvested must be > 0"
python3 -c "assert float('$TOTAL_VAL') > 0"  || fail "totalCurrentValue must be > 0"
pass "totalInvested=$TOTAL_INV  totalCurrentValue=$TOTAL_VAL"
pass "monthlyNetCashFlow=$NET_FLOW"
pass "allocationByType keys: $ALLOC"

# ── 8. Retirement settings + projection ──────────────────────────────────────
section "Retirement projection"

# Read default settings (auto-created on first access)
SETT=$(curl -sf "$GW/api/portfolio/retirement-settings" -H "Authorization: Bearer $ACCESS")
DEF_AGE=$(echo "$SETT" | json "d['retirementAge']")
[[ "$DEF_AGE" == "67" ]] || fail "Default retirementAge should be 67, got $DEF_AGE"
pass "Default retirementAge=$DEF_AGE"

# Projection
PROJ=$(curl -sf "$GW/api/portfolio/retirement" -H "Authorization: Bearer $ACCESS")
CURR_AGE=$(echo "$PROJ"  | json "d['currentAge']")
YRS=$(echo "$PROJ"       | json "d['yearsRemaining']")
NOMINAL=$(echo "$PROJ"   | json "d['nominalFutureValue']")
REAL=$(echo "$PROJ"      | json "d['realFutureValue']")

python3 -c "assert float('$NOMINAL') > float('$REAL'), 'Nominal must exceed real (inflation)'" \
  || fail "Inflation not reducing real value"
python3 -c "assert int('$CURR_AGE') == 31, f'Expected age 31 (DOB 1995-06-15, today 2026-06-17), got $CURR_AGE'" \
  || fail "Current age calculation wrong"
pass "currentAge=$CURR_AGE  yearsRemaining=$YRS"
pass "nominalFV=$NOMINAL  realFV=$REAL  (nominal > real ✓)"

# Update settings
UPD_SETT=$(curl -sf -X PUT "$GW/api/portfolio/retirement-settings" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{"retirementAge":65,"monthlyContribution":800.00,"expectedAnnualReturn":0.08,"expectedInflationRate":0.025}')
NEW_AGE=$(echo "$UPD_SETT" | json "d['retirementAge']")
[[ "$NEW_AGE" == "65" ]] || fail "Expected retirementAge=65 after update, got $NEW_AGE"
pass "Settings updated → retirementAge=$NEW_AGE"

# Projection reacts to new settings
PROJ2=$(curl -sf "$GW/api/portfolio/retirement" -H "Authorization: Bearer $ACCESS")
YRS2=$(echo "$PROJ2" | json "d['yearsRemaining']")
[[ "$YRS2" -lt "$YRS" ]] || fail "Retiring at 65 should leave fewer years than 67"
pass "Re-projection at age 65: yearsRemaining=$YRS2 (was $YRS) ✓"

# ── 9. Soft delete ────────────────────────────────────────────────────────────
section "Soft delete"

curl -sf -X DELETE "$GW/api/investments/$STOCK_ID" \
  -H "Authorization: Bearer $ACCESS" > /dev/null
AFTER=$(curl -sf "$GW/api/investments" -H "Authorization: Bearer $ACCESS")
AFTER_COUNT=$(echo "$AFTER" | json "len(d)")
[[ "$AFTER_COUNT" == "1" ]] || fail "Expected 1 investment after soft-delete, got $AFTER_COUNT"
pass "Soft-deleted investment hidden from list (1 remaining)"

# ── 10. Token refresh + revocation ───────────────────────────────────────────
section "Token refresh + revocation"

REF_RESP=$(curl -sf -X POST "$GW/api/auth/refresh" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\":\"$REFRESH\"}")
NEW_ACCESS=$(echo "$REF_RESP" | json "d['access_token']")
[[ -n "$NEW_ACCESS" ]] || fail "Token refresh failed"
pass "Refresh token issued new access token"

# Logout (revokes the refresh token)
curl -sf -X POST "$GW/api/auth/logout" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\":\"$REFRESH\"}" > /dev/null
pass "Logout → 204"

# Re-use revoked refresh token
REVOKED=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$GW/api/auth/refresh" \
  -H "Content-Type: application/json" \
  -d "{\"refresh_token\":\"$REFRESH\"}")
[[ "$REVOKED" == "401" ]] || fail "Expected 401 on revoked refresh token, got $REVOKED"
pass "Revoked refresh token → 401 ✓"

# ─────────────────────────────────────────────────────────────────────────────
printf "\n${GREEN}══════════════════════════════════════════════${NC}\n"
printf "${GREEN}  All smoke tests passed — PFIMS is healthy!  ${NC}\n"
printf "${GREEN}══════════════════════════════════════════════${NC}\n\n"
