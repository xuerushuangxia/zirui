import { assertSameOrigin, errorResponse, requestIpHash } from "@/lib/auth";
import { transaction } from "@/lib/db";
import { hashPassword, keyedHash } from "@/lib/security";
import { consumeSmsCode } from "@/lib/sms-verification";
import { normalizePhone } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    if (process.env.SMS_VERIFICATION_REQUIRED !== "true") return Response.json({ error: "短信找回功能正在配置中，请联系管理员。" }, { status: 503 });
    const input = await request.json() as Record<string, unknown>;
    const phone = normalizePhone(input.phone);
    const smsCode = typeof input.smsCode === "string" ? input.smsCode.trim() : "";
    const password = typeof input.password === "string" ? input.password : "";
    if (!/^1[3-9]\d{9}$/.test(phone)) return Response.json({ error: "请填写正确的中国大陆手机号。" }, { status: 400 });
    if (!/^\d{6}$/.test(smsCode)) return Response.json({ error: "请输入 6 位短信验证码。" }, { status: 400 });
    if (password.length < 8 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return Response.json({ error: "新密码需为 8—72 位，并同时包含字母和数字。" }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const ipHash = requestIpHash(request);
    const reset = await transaction(async (client) => {
      const verified = await consumeSmsCode(client, phone, "reset_password", smsCode);
      if (!verified) return false;
      const account = await client.query<{ id: string }>("SELECT id FROM accounts WHERE phone_hash = $1 AND status = 'active' LIMIT 1 FOR UPDATE", [keyedHash(`phone:${phone}`)]);
      const userId = account.rows[0]?.id;
      if (!userId) return false;
      await client.query("UPDATE accounts SET password_hash = $1, phone_verified_at = NOW(), updated_at = NOW() WHERE id = $2", [passwordHash, userId]);
      await client.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
      await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, detail, ip_hash)
        VALUES ($1::uuid, 'account.password.reset', 'account', $1::text, '{}'::jsonb, $2)`, [userId, ipHash]);
      return true;
    });
    if (!reset) return Response.json({ error: "验证码不正确、已过期或账号不可用。" }, { status: 400 });
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
