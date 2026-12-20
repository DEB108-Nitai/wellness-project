-- 60-day registration form asks for one Address line instead of City + Country (owner, 2026-12-20).
-- Registrations made before this keep their city and country; new ones store the address only.
ALTER TABLE challenge_registrations
  ADD COLUMN address VARCHAR(300) NULL AFTER country;
