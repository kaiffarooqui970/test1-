CREATE TABLE IF NOT EXISTS expenditures (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID         NOT NULL,
    category     VARCHAR(100) NOT NULL,
    description  VARCHAR(255),
    amount       NUMERIC(12, 2) NOT NULL,
    date         DATE         NOT NULL,
    is_recurring BOOLEAN      NOT NULL DEFAULT FALSE,
    frequency    VARCHAR(20),
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    -- A non-recurring entry must have no frequency; a recurring entry must have one
    CONSTRAINT expenditure_frequency_consistency CHECK (
        (is_recurring = FALSE AND frequency IS NULL)
        OR
        (is_recurring = TRUE  AND frequency IN ('MONTHLY','WEEKLY','ANNUAL'))
    ),
    CONSTRAINT expenditure_amount_positive
        CHECK (amount > 0)
);

CREATE INDEX idx_expenditures_user_id  ON expenditures (user_id);
CREATE INDEX idx_expenditures_date     ON expenditures (date);
CREATE INDEX idx_expenditures_category ON expenditures (user_id, category);
