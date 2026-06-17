CREATE TABLE IF NOT EXISTS retirement_settings (
    id                     UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                UUID     NOT NULL UNIQUE,
    retirement_age         INTEGER  NOT NULL DEFAULT 67,
    monthly_contribution   NUMERIC(12, 4) NOT NULL DEFAULT 0,
    expected_annual_return NUMERIC(6, 4) NOT NULL DEFAULT 0.0700,
    expected_inflation_rate NUMERIC(6, 4) NOT NULL DEFAULT 0.0300,
    updated_at             TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    CONSTRAINT retirement_age_range
        CHECK (retirement_age BETWEEN 55 AND 85),
    CONSTRAINT contribution_non_negative
        CHECK (monthly_contribution >= 0),
    CONSTRAINT return_rate_valid
        CHECK (expected_annual_return >= 0 AND expected_annual_return <= 1),
    CONSTRAINT inflation_rate_valid
        CHECK (expected_inflation_rate >= 0 AND expected_inflation_rate <= 1)
);

CREATE INDEX idx_retirement_settings_user_id ON retirement_settings (user_id);
