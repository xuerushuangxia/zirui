import { randomUUID } from "node:crypto";
import { assertSameOrigin, createSession, enforceRateLimit, errorResponse, isMiniProgramRequest, sessionCookie } from "@/lib/auth";
import { query, transaction } from "@/lib/db";
import { encryptPii, hashPassword, keyedHash } from "@/lib/security";
import { normalizePhone, validateRegistration } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const input = await request.json() as Record<string, unknown>;
    const validation = validateRegistration(input);
    if ("error" in validation) return Response.json({ error: validation.error }, { status: 400 });

    const phoneHash = keyedHash(`phone:${validation.phone}`);
    const studentHash = validation.studentId ? keyedHash(`student:${validation.studentId}`) : null;
    const ipHash = await enforceRateLimit(request, phoneHash, "register", 5, 60);
    const passwordHash = await hashPassword(validation.password);
    const userId = randomUUID();
    const displayName = `黎安同学${userId.slice(0, 4).toUpperCase()}`;
    const role = normalizePhone(process.env.ADMIN_BOOTSTRAP_PHONE) === validation.phone ? "admin" : "user";

    try {
      await transaction(async (client) => {
        await client.query(`INSERT INTO accounts
          (id, phone_hash, phone_cipher, student_id_hash, student_id_cipher, real_name_cipher, password_hash, role)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [
          userId,
          phoneHash,
          encryptPii(validation.phone),
          studentHash,
          validation.studentId ? encryptPii(validation.studentId) : null,
          validation.realName ? encryptPii(validation.realName) : null,
          passwordHash,
          role,
        ]);
        await client.query(`INSERT INTO profiles (user_id, display_name, school, avatar) VALUES ($1, $2, $3, $4)`, [
          userId,
          displayName,
          validation.school || "未填写院校",
          Array.from(displayName)[0] || "同",
        ]);
        await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, detail, ip_hash)
          VALUES ($1::uuid, 'account.register', 'account', $1::text, $2::jsonb, $3)`, [userId, JSON.stringify({ role }), ipHash]);
      });
    } catch (error) {
      if ((error as { code?: string }).code === "23505") {
        await query("INSERT INTO auth_attempts (identity_hash, ip_hash, action, succeeded) VALUES ($1, $2, 'register', FALSE)", [phoneHash, ipHash]);
        return Response.json({ error: "该手机号已经注册，请直接登录。" }, { status: 409 });
      }
      throw error;
    }

    await query("INSERT INTO auth_attempts (identity_hash, ip_hash, action, succeeded) VALUES ($1, $2, 'register', TRUE)", [phoneHash, ipHash]);
    const session = await createSession(userId, request);
    const miniProgram = isMiniProgramRequest(request);
    const response = Response.json({ ok: true, role, ...(miniProgram ? { token: session.token, expiresAt: session.expiresAt.toISOString() } : {}) }, { status: 201 });
    response.headers.append("Set-Cookie", sessionCookie(session.token, session.expiresAt));
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
