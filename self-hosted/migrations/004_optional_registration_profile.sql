-- Registration now only requires a phone number and password.
-- Existing identity data is preserved, while new accounts may omit it.
ALTER TABLE accounts ALTER COLUMN student_id_hash DROP NOT NULL;
ALTER TABLE accounts ALTER COLUMN student_id_cipher DROP NOT NULL;
ALTER TABLE accounts ALTER COLUMN real_name_cipher DROP NOT NULL;

ALTER TABLE profiles ALTER COLUMN school SET DEFAULT '未填写院校';

