import { env } from "cloudflare:workers";

export type RequestUser = {
  userId: string;
  email: string;
  displayName: string;
};

let schemaPromise: Promise<void> | null = null;

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    display_name TEXT NOT NULL,
    school TEXT NOT NULL DEFAULT '待完善院校',
    grade TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    avatar TEXT NOT NULL DEFAULT '同',
    avatar_tone TEXT NOT NULL DEFAULT 'sand',
    verification_status TEXT NOT NULL DEFAULT 'unverified',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS community_posts (
    id INTEGER PRIMARY KEY,
    user_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_school TEXT NOT NULL,
    avatar TEXT NOT NULL,
    avatar_tone TEXT NOT NULL DEFAULT 'sand',
    category TEXT NOT NULL,
    help_type TEXT,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS community_comments (
    id INTEGER PRIMARY KEY,
    post_id INTEGER NOT NULL,
    user_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_school TEXT NOT NULL,
    avatar TEXT NOT NULL,
    avatar_tone TEXT NOT NULL DEFAULT 'sand',
    body TEXT NOT NULL,
    reply_to TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS post_likes (
    user_id TEXT NOT NULL,
    post_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, post_id)
  )`,
  `CREATE TABLE IF NOT EXISTS post_saves (
    user_id TEXT NOT NULL,
    post_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, post_id)
  )`,
  `CREATE TABLE IF NOT EXISTS event_registrations (
    user_id TEXT NOT NULL,
    event_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, event_id)
  )`,
  "CREATE INDEX IF NOT EXISTS idx_community_posts_created_at ON community_posts(created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_community_posts_user_id ON community_posts(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_community_comments_post_id ON community_comments(post_id, created_at)",
  "CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON post_likes(post_id)",
  "CREATE INDEX IF NOT EXISTS idx_post_saves_user_id ON post_saves(user_id)",
];

export function getD1(): D1Database {
  if (!env.DB) throw new Error("数据库暂时不可用，请稍后重试。");
  return env.DB;
}

export async function ensureCommunitySchema() {
  if (!schemaPromise) {
    const db = getD1();
    schemaPromise = db.batch(schemaStatements.map((statement) => db.prepare(statement))).then(async () => {
      await db.prepare("PRAGMA optimize").run();
    });
  }
  await schemaPromise;
}

export function getRequestUser(request: Request): RequestUser | null {
  const userId = request.headers.get("oai-authenticated-user-id");
  const email = request.headers.get("oai-authenticated-user-email");
  if (userId && email) {
    const encodedName = request.headers.get("oai-authenticated-user-full-name");
    const name = encodedName && request.headers.get("oai-authenticated-user-full-name-encoding") === "percent-encoded-utf-8"
      ? safeDecode(encodedName)
      : null;
    return { userId, email, displayName: name || email.split("@")[0] || "黎安同学" };
  }

  const hostname = new URL(request.url).hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return { userId: "local-preview-user", email: "preview@lian.local", displayName: "林同学" };
  }
  return null;
}

export async function ensureProfile(user: RequestUser) {
  const db = getD1();
  const avatar = Array.from(user.displayName)[0] || "同";
  await db.prepare(`INSERT INTO profiles (user_id, email, display_name, avatar)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET email = excluded.email`).bind(
    user.userId,
    user.email,
    user.displayName,
    avatar,
  ).run();
}

export function relativeTime(value: string) {
  const time = new Date(value.endsWith("Z") ? value : `${value.replace(" ", "T")}Z`).getTime();
  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days} 天前` : new Date(time).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" });
}

export function makeId() {
  return Date.now() * 1000 + Math.floor(Math.random() * 1000);
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}
