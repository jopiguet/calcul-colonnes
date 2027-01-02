-- GDPR (docs/privacy.md): which version of the sign-up declaration an account accepted — an adult, the privacy
-- page read, players only for oneself or for children under one's parental responsibility. Older accounts: NULL.
ALTER TABLE accounts ADD COLUMN declaration TEXT;
ALTER TABLE accounts ADD COLUMN declared_at BIGINT;
