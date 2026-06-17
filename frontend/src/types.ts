// ── Auth (FastAPI returns snake_case) ─────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser;
}

export interface AccessTokenResponse {
  access_token: string;
}

// ── Finance (Spring Boot returns camelCase) ───────────────────────────────────

export type AssetType =
  | 'STOCK'
  | 'BOND'
  | 'CRYPTO'
  | 'ETF'
  | 'MUTUAL_FUND'
  | 'REAL_ESTATE'
  | 'OTHER';

export type Frequency = 'MONTHLY' | 'WEEKLY' | 'ANNUAL' | 'ONE_TIME';

export interface Investment {
  id: string;
  assetName: string;
  assetType: AssetType;
  amountInvested: number;
  purchaseDate: string;
  expectedReturnRate: number;
  actualReturnRate: number | null;
  currentValue: number;
  gainLossAbsolute: number;
  gainLossPercent: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InvestmentRequest {
  assetName: string;
  assetType: AssetType;
  amountInvested: number;
  purchaseDate: string;
  expectedReturnRate: number;
  actualReturnRate: number | null;
  notes: string | null;
}

export interface IncomeSource {
  id: string;
  sourceName: string;
  amount: number;
  frequency: Frequency;
  monthlyEquivalent: number;
  startDate: string;
  endDate: string | null;
  createdAt: string;
}

export interface IncomeSourceRequest {
  sourceName: string;
  amount: number;
  frequency: Frequency;
  startDate: string;
  endDate: string | null;
}

export interface Expenditure {
  id: string;
  category: string;
  description: string | null;
  amount: number;
  date: string;
  recurring: boolean;
  frequency: Frequency | null;
  createdAt: string;
}

export interface ExpenditureRequest {
  category: string;
  description: string | null;
  amount: number;
  date: string;
  recurring: boolean;
  frequency: Frequency | null;
}

export interface RetirementSettings {
  id: string;
  retirementAge: number;
  monthlyContribution: number;
  expectedAnnualReturn: number;
  expectedInflationRate: number;
  updatedAt: string;
}

export interface RetirementSettingsRequest {
  retirementAge: number;
  monthlyContribution: number;
  expectedAnnualReturn: number;
  expectedInflationRate: number;
}

export interface RetirementProjection {
  currentAge: number;
  retirementAge: number;
  yearsRemaining: number;
  currentPortfolioValue: number;
  monthlyContribution: number;
  expectedAnnualReturn: number;
  inflationRate: number;
  nominalFutureValue: number;
  realFutureValue: number;
}

export interface PortfolioOverview {
  totalInvested: number;
  totalCurrentValue: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  allocationByType: Record<string, number>;
  investmentCountByType: Record<string, number>;
  monthlyNetCashFlow: number;
}
