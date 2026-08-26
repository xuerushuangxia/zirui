import { query } from "./db";
import { keyedHash, newSessionToken, sessionTokenHash } from "./security";

export const SESSION_COOKIE = "lian_session";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  displayName: string;
  school: string;
  grade: string;
  bio: string;
  avatar: string;
  avatarTone: string;
  verificationStatus: "pending" | "verified" | "rejected";
};

type SessionRow = {
  id: string;
  role: "user" | "admin";
  status: "active" | "suspended";
  display_name: string;
  school: string;
  grade: string;
  bio: string;
  avatar: string;
  avatar_tone: string;
  verification_status: "pending" | "verified" | "rejected";
};

export async function getSessionUser(request: Request): Promise<SessionUser | null> {
  const token = requestToken(request);
  if (!token) return null;
  const result = await query<SessionRow>(`
    SELECT a.id, a.role, a.status, p.display_name, p.school, p.grade, p.bio, p.avatar, p.avatar_tone, p.verification_status
    FROM sessions s
    JOIN accounts a ON a.id = s.user_id
    JOIN profiles p ON p.user_id = a.id
    WHERE s.token_hash = $1 AND s.expires_at > NOW()
    LIMIT 1
  `, [sessionTokenHash(token)]);
  const row = result.rows[0];
  if (!row || row.status !== "active") return null;
  return {
    id: row.id,
    role: row.role,
    status: row.status,
    displayName: row.display_name,
    school: row.school,
    grade: row.grade,
    bio: row.bio,
    avatar: row.avatar,
    avatarTone: row.avatar_tone,
    verificationStatus: row.verification_status,
  };
}

export async function requireSessionUser(request: Request) {
  const user = await getSessionUser(request);
  if (!user) throw new HttpError(401, "请先注册或登录。", "/auth");
  return user;
}

export async function requireAdmin(request: Request) {
  const user = await requireSessionUser(request);
  if (user.role !== "admin") throw new HttpError(403, "你没有后台管理权限。");
  return user;
}

export async function createSession(userId: string, request: Request) {
  const token = newSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await query(`INSERT INTO sessions (user_id, token_hash, ip_hash, user_agent, expires_at) VALUES ($1, $2, $3, $4, $5)`, [
    userId,
    sessionTokenHash(token),
    requestIpHash(request),
    (request.headers.get("user-agent") || "").slice(0, 300),
    expiresAt,
  ]);
  return { token, expiresAt };
}

export async function destroySession(request: Request) {
  const token = requestToken(request);
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [sessionTokenHash(token)]);
}

export function isMiniProgramRequest(request: Request) {
  return request.headers.get("x-client-type") === "miniprogram";
}

function requestToken(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  return bearer || parseCookies(request.headers.get("cookie") || "").get(SESSION_COOKIE);
}

export function sessionCookie(token: string, expiresAt: Date) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; ${process.env.NODE_ENV === "production" ? "Secure; " : ""}Expires=${expiresAt.toUTCString()}`;
}

export function clearedSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", "");
  const expected = forwardedHost ? `${forwardedProto}://${forwardedHost}` : new URL(request.url).origin;
  if (origin !== expected) throw new HttpError(403, "请求来源校验失败。");
}

export function requestIpHash(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown").split(",")[0].trim();
  return keyedHash(`ip:${ip}`);
}

export async function enforceRateLimit(request: Request, identityHash: string, action: string, limit: number, minutes: number) {
  const ipHash = requestIpHash(request);
  const result = await query<{ count: string }>(`
    SELECT COUNT(*)::text AS count FROM auth_attempts
    WHERE identity_hash = $1 AND ip_hash = $2 AND action = $3 AND created_at > NOW() - ($4::text || ' minutes')::interval
  `, [identityHash, ipHash, action, minutes]);
  if (Number(result.rows[0]?.count || 0) >= limit) throw new HttpError(429, "尝试次数过多，请稍后再试。");
  return ipHash;
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public redirectTo?: string) {
    super(message);
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) return Response.json({ error: error.message, redirectTo: error.redirectTo }, { status: error.status });
  console.error(error);
  const message = process.env.NODE_ENV === "production" ? "服务器暂时不可用，请稍后重试。" : error instanceof Error ? error.message : "服务器暂时不可用。";
  return Response.json({ error: message }, { status: 500 });
}

function parseCookies(value: string) {
  return new Map(value.split(";").map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? [part.trim(), ""] : [part.slice(0, index).trim(), safeDecode(part.slice(index + 1))];
  }));
}

function safeDecode(value: string) {
  try { return decodeURIComponent(value); } catch { return ""; }
}
