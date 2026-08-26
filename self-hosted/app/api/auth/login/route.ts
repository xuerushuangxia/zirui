import { assertSameOrigin, createSession, enforceRateLimit, errorResponse, HttpError, isMiniProgramRequest, sessionCookie } from "@/lib/auth";
import { query } from "@/lib/db";
import { keyedHash, verifyPassword } from "@/lib/security";
import { normalizePhone } from "@/lib/validation";

export const dynamic = "force-dynamic";

type AccountRow = { id: string; password_hash: string; role: "user" | "admin"; status: "active" | "suspended" };

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const input = await request.json() as Record<string, unknown>;
    const phone = normalizePhone(input.phone);
    const password = typeof input.password === "string" ? input.password : "";
    if (!/^1[3-9]\d{9}$/.test(phone) || !password) return Response.json({ error: "手机号或密码不正确。" }, { status: 400 });

    const phoneHash = keyedHash(`phone:${phone}`);
    const ipHash = await enforceRateLimit(request, phoneHash, "login", 8, 15);
    const result = await query<AccountRow>("SELECT id, password_hash, role, status FROM accounts WHERE phone_hash = $1 LIMIT 1", [phoneHash]);
    const account = result.rows[0];
    const valid = account ? await verifyPassword(password, account.password_hash) : false;
    await query("INSERT INTO auth_attempts (identity_hash, ip_hash, action, succeeded) VALUES ($1, $2, 'login', $3)", [phoneHash, ipHash, valid]);
    if (!account || !valid) throw new HttpError(401, "手机号或密码不正确。");
    if (account.status !== "active") throw new HttpError(403, "该账号已被暂停使用，请联系管理员。");

    await query("UPDATE accounts SET last_login_at = NOW() WHERE id = $1", [account.id]);
    const session = await createSession(account.id, request);
    const miniProgram = isMiniProgramRequest(request);
    const response = Response.json({ ok: true, role: account.role, ...(miniProgram ? { token: session.token, expiresAt: session.expiresAt.toISOString() } : {}) });
    response.headers.append("Set-Cookie", sessionCookie(session.token, session.expiresAt));
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
