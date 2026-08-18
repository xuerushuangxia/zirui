import { createCipheriv, createDecipheriv, createHmac, pbkdf2 as pbkdf2Callback, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const pbkdf2 = promisify(pbkdf2Callback);
const PASSWORD_ITERATIONS = 600_000;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derived = await pbkdf2(password, salt, PASSWORD_ITERATIONS, 32, "sha256");
  return `pbkdf2-sha256$${PASSWORD_ITERATIONS}$${salt.toString("base64")}$${derived.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, iterationsText, saltText, hashText] = stored.split("$");
  if (algorithm !== "pbkdf2-sha256" || !iterationsText || !saltText || !hashText) return false;
  const iterations = Number(iterationsText);
  if (!Number.isSafeInteger(iterations) || iterations < 100_000) return false;
  const expected = Buffer.from(hashText, "base64");
  const actual = await pbkdf2(password, Buffer.from(saltText, "base64"), iterations, expected.length, "sha256");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function encryptPii(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", piiKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

export function decryptPii(value: string) {
  const [ivText, tagText, encryptedText] = value.split(".");
  if (!ivText || !tagText || !encryptedText) throw new Error("敏感数据格式无效");
  const decipher = createDecipheriv("aes-256-gcm", piiKey(), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedText, "base64url")), decipher.final()]).toString("utf8");
}

export function keyedHash(value: string) {
  const pepper = process.env.SESSION_PEPPER;
  if (!pepper || pepper.length < 32) throw new Error("缺少安全的 SESSION_PEPPER 配置。");
  return createHmac("sha256", pepper).update(value).digest("hex");
}

export function newSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function sessionTokenHash(token: string) {
  return keyedHash(`session:${token}`);
}

function piiKey() {
  const encoded = process.env.PII_ENCRYPTION_KEY;
  if (!encoded) throw new Error("缺少 PII_ENCRYPTION_KEY，敏感信息加密尚未配置。");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("PII_ENCRYPTION_KEY 必须是 32 字节 Base64 密钥。");
  return key;
}
