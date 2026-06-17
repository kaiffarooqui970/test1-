CREATE TABLE IF NOT EXISTS income_sources (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    amount      NUMERIC(12, 2) NOT NULL,
    frequency   VARCHAR(20)  NOT NULL,
    start_date  DATE         NOT NULL,
    end_date    DATE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    CONSTRAINT income_frequency_check
        CHECK (frequency IN ('MONTHLY','WEEKLY','ANNUAL','ONE_TIME')),
    CONSTRAINT income_amount_positive
        CHECK (amount > 0)
);

CREATE INDEX idx_income_sources_user_id ON income_sources (user_id);
