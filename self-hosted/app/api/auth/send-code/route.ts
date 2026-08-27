import { randomInt } from "node:crypto";
import { assertSameOrigin, errorResponse, HttpError, requestIpHash } from "@/lib/auth";
import { query } from "@/lib/db";
import { keyedHash } from "@/lib/security";
import { sendVerificationSms, smsCodeTtlMinutes } from "@/lib/sms";
import type { SmsPurpose } from "@/lib/sms-verification";
import { normalizePhone } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (process.env.SMS_VERIFICATION_REQUIRED !== "true") return Response.json({ error: "短信验证正在配置中，请稍后再试。" }, { status: 503 });
    const input = await request.json() as Record<string, unknown>;
    const phone = normalizePhone(input.phone);
    const purpose: SmsPurpose | null = input.purpose === "register" ? "register" : input.purpose === "reset_password" ? "reset_password" : null;
    if (!/^1[3-9]\d{9}$/.test(phone) || !purpose) return Response.json({ error: "手机号或验证码用途不正确。" }, { status: 400 });

    const phoneHash = keyedHash(`phone:${phone}`);
    const ipHash = requestIpHash(request);
    const account = await query("SELECT 1 FROM accounts WHERE phone_hash = $1 LIMIT 1", [phoneHash]);
    if (purpose === "register" && account.rowCount) return Response.json({ error: "该手机号已经注册，请直接登录。" }, { status: 409 });
    if (purpose === "reset_password" && !account.rowCount) {
      return Response.json({ ok: true, expiresIn: smsCodeTtlMinutes() * 60 });
    }

    const limits = await query<{ recent: string; phone_today: string; ip_today: string }>(`SELECT
      (SELECT COUNT(*) FROM sms_verification_codes WHERE phone_hash = $1 AND purpose = $2 AND created_at > NOW() - INTERVAL '60 seconds')::text AS recent,
      (SELECT COUNT(*) FROM sms_verification_codes WHERE phone_hash = $1 AND created_at > NOW() - INTERVAL '1 day')::text AS phone_today,
      (SELECT COUNT(*) FROM sms_verification_codes WHERE ip_hash = $3 AND created_at > NOW() - INTERVAL '1 day')::text AS ip_today`, [phoneHash, purpose, ipHash]);
    const limit = limits.rows[0];
    if (Number(limit?.recent || 0) > 0) throw new HttpError(429, "请等待 60 秒后再获取验证码。");
    if (Number(limit?.phone_today || 0) >= 5 || Number(limit?.ip_today || 0) >= 15) throw new HttpError(429, "今天获取验证码次数过多，请明天再试。");

    const code = String(randomInt(100000, 1_000_000));
    const ttl = smsCodeTtlMinutes();
    const inserted = await query<{ id: string }>(`INSERT INTO sms_verification_codes
      (phone_hash, purpose, code_hash, ip_hash, expires_at)
      VALUES ($1, $2, $3, $4, NOW() + ($5::text || ' minutes')::interval) RETURNING id::text`,
      [phoneHash, purpose, keyedHash(`sms:${purpose}:${phone}:${code}`), ipHash, ttl]);
    const id = inserted.rows[0]?.id;
    try {
      const requestId = await sendVerificationSms(phone, code);
      await query("UPDATE sms_verification_codes SET provider_request_id = $1 WHERE id = $2", [requestId, id]);
    } catch (error) {
      await query("DELETE FROM sms_verification_codes WHERE id = $1", [id]);
      throw error;
    }
    return Response.json({ ok: true, expiresIn: ttl * 60 });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("短信")) return Response.json({ error: error.message }, { status: 503 });
    return errorResponse(error);
  }
}
