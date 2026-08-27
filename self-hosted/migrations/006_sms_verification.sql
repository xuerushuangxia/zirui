ALTER TABLE accounts
  ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS sms_verification_codes (
  id BIGSERIAL PRIMARY KEY,
  phone_hash CHAR(64) NOT NULL,
  purpose VARCHAR(24) NOT NULL CHECK (purpose IN ('register', 'reset_password')),
  code_hash CHAR(64) NOT NULL,
  ip_hash CHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts SMALLINT NOT NULL DEFAULT 0,
  consumed_at TIMESTAMPTZ,
  provider_request_id VARCHAR(160),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sms_codes_verify
  ON sms_verification_codes(phone_hash, purpose, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sms_codes_ip_created
  ON sms_verification_codes(ip_hash, created_at DESC);
