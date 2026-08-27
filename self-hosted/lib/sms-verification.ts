import { timingSafeEqual } from "node:crypto";
import type { PoolClient } from "pg";
import { keyedHash } from "./security";

export type SmsPurpose = "register" | "reset_password";

export async function consumeSmsCode(client: PoolClient, phone: string, purpose: SmsPurpose, code: string) {
  const phoneHash = keyedHash(`phone:${phone}`);
  const result = await client.query<{ id: string; code_hash: string; attempts: number }>(`SELECT id::text, code_hash, attempts
    FROM sms_verification_codes
    WHERE phone_hash = $1 AND purpose = $2 AND consumed_at IS NULL AND expires_at > NOW()
    ORDER BY created_at DESC LIMIT 1 FOR UPDATE`, [phoneHash, purpose]);
  const record = result.rows[0];
  if (!record || record.attempts >= 5) return false;
  const actual = keyedHash(`sms:${purpose}:${phone}:${code}`);
  const expectedBuffer = Buffer.from(record.code_hash, "hex");
  const actualBuffer = Buffer.from(actual, "hex");
  const valid = expectedBuffer.length === actualBuffer.length && timingSafeEqual(expectedBuffer, actualBuffer);
  if (!valid) {
    await client.query("UPDATE sms_verification_codes SET attempts = attempts + 1 WHERE id = $1", [record.id]);
    return false;
  }
  const consumed = await client.query("UPDATE sms_verification_codes SET consumed_at = NOW() WHERE id = $1 AND consumed_at IS NULL RETURNING id", [record.id]);
  return Boolean(consumed.rowCount);
}
