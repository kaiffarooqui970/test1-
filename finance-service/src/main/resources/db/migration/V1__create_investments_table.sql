CREATE TABLE IF NOT EXISTS investments (
    id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id              UUID        NOT NULL,
    asset_name           VARCHAR(255) NOT NULL,
    asset_type           VARCHAR(50) NOT NULL,
    amount_invested      NUMERIC(15, 2) NOT NULL,
    purchase_date        DATE        NOT NULL,
    expected_return_rate NUMERIC(6, 4) NOT NULL,
    actual_return_rate   NUMERIC(6, 4),
    current_value        NUMERIC(15, 2) NOT NULL,
    notes                TEXT,
    deleted              BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    CONSTRAINT investments_asset_type_check
        CHECK (asset_type IN ('STOCK','BOND','CRYPTO','ETF','MUTUAL_FUND','REAL_ESTATE','OTHER')),
    CONSTRAINT investments_amount_positive
        CHECK (amount_invested > 0),
    CONSTRAINT investments_current_value_non_negative
        CHECK (current_value >= 0),
    CONSTRAINT investments_expected_rate_range
        CHECK (expected_return_rate >= 0 AND expected_return_rate <= 5)
);

CREATE INDEX idx_investments_user_id       ON investments (user_id);
CREATE INDEX idx_investments_user_type     ON investments (user_id, asset_type);
CREATE INDEX idx_investments_purchase_date ON investments (purchase_date);
