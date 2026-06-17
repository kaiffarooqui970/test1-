-- Run once on first startup by the PostgreSQL Docker entrypoint.
-- gen_random_uuid() is built-in from PG13+; pgcrypto adds extra hash functions.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
