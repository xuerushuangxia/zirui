import { ensureCommunitySchema, ensureProfile, getD1, getRequestUser, makeId, relativeTime } from "../../../db/community";

export const dynamic = "force-dynamic";

const channels = new Set(["园区日常", "园区新闻", "园区地图", "美食推荐", "恋爱交友", "社团组织", "周边旅行", "园区互助"]);
const helpTypes = new Set(["失物招领", "二手闲置", "拼车搭子", "临时求助"]);

type ProfileRow = {
  user_id: string;
  email: string;
  display_name: string;
  school: string;
  grade: string;
  bio: string;
  avatar: string;
  avatar_tone: string;
  verification_status: string;
};

type PostRow = {
  id: number;
  user_id: string;
  author_name: string;
  author_school: string;
  avatar: string;
  avatar_tone: string;
  category: string;
  help_type: string | null;
  title: string;
  body: string;
  created_at: string;
};

type CommentRow = {
  id: number;
  post_id: number;
  user_id: string;
  author_name: string;
  author_school: string;
  avatar: string;
  avatar_tone: string;
  body: string;
  reply_to: string | null;
  created_at: string;
};

type CountRow = { post_id: number; count: number };

export async function GET(request: Request) {
  try {
    await ensureCommunitySchema();
    const db = getD1();
    const user = getRequestUser(request);
    if (user) await ensureProfile(user);

    const [postRows, commentRows, likeRows, commentCountRows, profileRow, likedRows, savedRows, eventRows] = await Promise.all([
      db.prepare("SELECT * FROM community_posts ORDER BY created_at DESC, id DESC LIMIT 200").all<PostRow>(),
      db.prepare("SELECT * FROM community_comments ORDER BY created_at DESC, id DESC LIMIT 500").all<CommentRow>(),
      db.prepare("SELECT post_id, COUNT(*) AS count FROM post_likes GROUP BY post_id").all<CountRow>(),
      db.prepare("SELECT post_id, COUNT(*) AS count FROM community_comments GROUP BY post_id").all<CountRow>(),
      user ? db.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.userId).first<ProfileRow>() : Promise.resolve(null),
      user ? db.prepare("SELECT post_id FROM post_likes WHERE user_id = ?").bind(user.userId).all<{ post_id: number }>() : Promise.resolve({ results: [] }),
      user ? db.prepare("SELECT post_id FROM post_saves WHERE user_id = ?").bind(user.userId).all<{ post_id: number }>() : Promise.resolve({ results: [] }),
      user ? db.prepare("SELECT event_id FROM event_registrations WHERE user_id = ?").bind(user.userId).all<{ event_id: number }>() : Promise.resolve({ results: [] }),
    ]);

    const likeCounts = Object.fromEntries(likeRows.results.map((row) => [row.post_id, Number(row.count)]));
    const commentCounts = Object.fromEntries(commentCountRows.results.map((row) => [row.post_id, Number(row.count)]));
    const posts = postRows.results.map((row) => ({
      id: row.id,
      author: row.author_name,
      school: row.author_school,
      time: relativeTime(row.created_at),
      avatar: row.avatar,
      avatarTone: row.avatar_tone,
      category: row.category,
      helpType: row.help_type || undefined,
      title: row.title,
      body: row.body,
      likes: likeCounts[row.id] || 0,
      comments: commentCounts[row.id] || 0,
      ownedByCurrentUser: user?.userId === row.user_id,
    }));
    const comments = commentRows.results.map((row) => ({
      id: row.id,
      postId: row.post_id,
      author: row.author_name,
      school: row.author_school,
      time: relativeTime(row.created_at),
      avatar: row.avatar,
      avatarTone: row.avatar_tone,
      body: row.body,
      likes: 0,
      replyTo: row.reply_to || undefined,
      authorLiked: user?.userId === row.user_id,
    }));

    return Response.json({
      authenticated: Boolean(user),
      profile: profileRow ? {
        userId: profileRow.user_id,
        email: profileRow.email,
        displayName: profileRow.display_name,
        school: profileRow.school,
        grade: profileRow.grade,
        bio: profileRow.bio,
        avatar: profileRow.avatar,
        avatarTone: profileRow.avatar_tone,
        verificationStatus: profileRow.verification_status,
      } : null,
      posts,
      comments,
      likeCounts,
      commentCounts,
      likedPostIds: likedRows.results.map((row) => row.post_id),
      savedPostIds: savedRows.results.map((row) => row.post_id),
      joinedEventIds: eventRows.results.map((row) => row.event_id),
    });
  } catch (error) {
    return routeError(error);
  }
}

export async function POST(request: Request) {
  try {
    await ensureCommunitySchema();
    const user = getRequestUser(request);
    if (!user) return Response.json({ error: "请先登录后再操作。", signInUrl: "/signin-with-chatgpt?return_to=%2F" }, { status: 401 });
    await ensureProfile(user);
    const db = getD1();
    const payload = await request.json() as Record<string, unknown>;
    const action = cleanText(payload.action, 32);
    const profile = await db.prepare("SELECT * FROM profiles WHERE user_id = ?").bind(user.userId).first<ProfileRow>();
    if (!profile) throw new Error("账号资料初始化失败。");

    if (action === "profile" || action === "verification") {
      const displayName = cleanText(payload.displayName, 24);
      const school = cleanText(payload.school, 40);
      const grade = cleanText(payload.grade, 32);
      const bio = cleanText(payload.bio, 120);
      if (!displayName || !school) return Response.json({ error: "请填写昵称和学校。" }, { status: 400 });
      const avatar = Array.from(displayName)[0] || "同";
      const status = action === "verification" ? "pending" : profile.verification_status;
      await db.prepare("UPDATE profiles SET display_name = ?, school = ?, grade = ?, bio = ?, avatar = ?, verification_status = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?")
        .bind(displayName, school, grade, bio, avatar, status, user.userId).run();
      return Response.json({ ok: true });
    }

    if (action === "post") {
      const category = cleanText(payload.category, 20);
      const title = cleanText(payload.title, 42);
      const body = cleanText(payload.body, 500);
      const helpType = cleanText(payload.helpType, 20);
      if (!channels.has(category) || !title || !body) return Response.json({ error: "帖子内容不完整。" }, { status: 400 });
      await db.prepare(`INSERT INTO community_posts (id, user_id, author_name, author_school, avatar, avatar_tone, category, help_type, title, body)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(makeId(), user.userId, profile.display_name, profile.school, profile.avatar, profile.avatar_tone, category, category === "园区互助" && helpTypes.has(helpType) ? helpType : null, title, body).run();
      return Response.json({ ok: true }, { status: 201 });
    }

    if (action === "comment") {
      const postId = positiveInteger(payload.postId);
      const body = cleanText(payload.body, 280);
      const replyTo = cleanText(payload.replyTo, 24);
      if (!postId || !body) return Response.json({ error: "评论内容不完整。" }, { status: 400 });
      await db.prepare(`INSERT INTO community_comments (id, post_id, user_id, author_name, author_school, avatar, avatar_tone, body, reply_to)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(makeId(), postId, user.userId, profile.display_name, profile.school, profile.avatar, profile.avatar_tone, body, replyTo || null).run();
      return Response.json({ ok: true }, { status: 201 });
    }

    if (action === "like" || action === "save") {
      const postId = positiveInteger(payload.postId);
      if (!postId) return Response.json({ error: "帖子不存在。" }, { status: 400 });
      const table = action === "like" ? "post_likes" : "post_saves";
      const exists = await db.prepare(`SELECT 1 AS found FROM ${table} WHERE user_id = ? AND post_id = ?`).bind(user.userId, postId).first();
      if (exists) await db.prepare(`DELETE FROM ${table} WHERE user_id = ? AND post_id = ?`).bind(user.userId, postId).run();
      else await db.prepare(`INSERT INTO ${table} (user_id, post_id) VALUES (?, ?)`).bind(user.userId, postId).run();
      return Response.json({ ok: true, active: !exists });
    }

    if (action === "event") {
      const eventId = positiveInteger(payload.eventId);
      if (!eventId) return Response.json({ error: "活动不存在。" }, { status: 400 });
      const exists = await db.prepare("SELECT 1 AS found FROM event_registrations WHERE user_id = ? AND event_id = ?").bind(user.userId, eventId).first();
      if (exists) await db.prepare("DELETE FROM event_registrations WHERE user_id = ? AND event_id = ?").bind(user.userId, eventId).run();
      else await db.prepare("INSERT INTO event_registrations (user_id, event_id) VALUES (?, ?)").bind(user.userId, eventId).run();
      return Response.json({ ok: true, active: !exists });
    }

    return Response.json({ error: "不支持的操作。" }, { status: 400 });
  } catch (error) {
    return routeError(error);
  }
}

function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function positiveInteger(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 0;
}

function routeError(error: unknown) {
  const message = error instanceof Error ? error.message : "服务器暂时不可用。";
  return Response.json({ error: message }, { status: 500 });
}
