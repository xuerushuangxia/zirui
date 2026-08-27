import { assertSameOrigin, errorResponse, requireSessionUser } from "@/lib/auth";
import { query, transaction } from "@/lib/db";
import { cleanText } from "@/lib/validation";

export const dynamic = "force-dynamic";

const channels = new Set(["园区日常", "园区新闻", "园区地图", "美食推荐", "恋爱交友", "社团组织", "周边旅行", "园区互助"]);
const helpTypes = new Set(["失物招领", "二手闲置", "拼车搭子", "临时求助"]);

type PostRow = {
  id: string;
  user_id: string;
  display_name: string;
  school: string;
  avatar: string;
  avatar_tone: string;
  verification_status: string;
  category: string;
  help_type: string | null;
  title: string;
  body: string;
  created_at: Date;
  likes: string;
  comments: string;
  views: string;
};

type CommentRow = {
  id: string;
  post_id: string;
  user_id: string;
  display_name: string;
  school: string;
  avatar: string;
  avatar_tone: string;
  body: string;
  reply_to: string | null;
  created_at: Date;
  post_user_id: string;
};

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const [posts, comments, likeCounts, commentCounts, liked, saved, events, channelCounts, hotPosts] = await Promise.all([
      query<PostRow>(`SELECT p.id::text, p.user_id, pr.display_name, pr.school, pr.avatar, pr.avatar_tone, pr.verification_status,
        p.category, p.help_type, p.title, p.body, p.created_at,
        (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id)::text AS likes,
        (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id AND c.status = 'active')::text AS comments,
        (SELECT COUNT(*) FROM post_views v WHERE v.post_id = p.id)::text AS views
        FROM community_posts p JOIN profiles pr ON pr.user_id = p.user_id
        WHERE p.status = 'active' ORDER BY p.created_at DESC LIMIT 200`),
      query<CommentRow>(`SELECT c.id::text, c.post_id::text, c.user_id, pr.display_name, pr.school, pr.avatar, pr.avatar_tone,
        c.body, c.reply_to, c.created_at, post.user_id AS post_user_id
        FROM community_comments c
        JOIN profiles pr ON pr.user_id = c.user_id
        JOIN community_posts post ON post.id = c.post_id
        WHERE c.status = 'active' AND post.status = 'active'
        ORDER BY c.created_at DESC LIMIT 500`),
      query<{ post_id: string; count: string }>("SELECT post_id::text, COUNT(*)::text AS count FROM post_likes GROUP BY post_id"),
      query<{ post_id: string; count: string }>("SELECT post_id::text, COUNT(*)::text AS count FROM community_comments WHERE status = 'active' GROUP BY post_id"),
      query<{ post_id: string }>("SELECT post_id::text FROM post_likes WHERE user_id = $1", [user.id]),
      query<{ post_id: string }>("SELECT post_id::text FROM post_saves WHERE user_id = $1", [user.id]),
      query<{ event_id: number }>("SELECT event_id FROM event_registrations WHERE user_id = $1", [user.id]),
      query<{ category: string; count: string }>("SELECT category, COUNT(*)::text AS count FROM community_posts WHERE status = 'active' GROUP BY category"),
      query<{ id: string; title: string; category: string; views: string; likes: string; comments: string; heat: string }>(`
        SELECT p.id::text, p.title, p.category,
          COALESCE(v.count, 0)::text AS views,
          COALESCE(l.count, 0)::text AS likes,
          COALESCE(c.count, 0)::text AS comments,
          (COALESCE(v.count, 0) + COALESCE(l.count, 0) * 5 + COALESCE(c.count, 0) * 8)::text AS heat
        FROM community_posts p
        LEFT JOIN LATERAL (SELECT COUNT(*) AS count FROM post_views WHERE post_id = p.id AND last_viewed_at >= NOW() - INTERVAL '7 days') v ON TRUE
        LEFT JOIN LATERAL (SELECT COUNT(*) AS count FROM post_likes WHERE post_id = p.id AND created_at >= NOW() - INTERVAL '7 days') l ON TRUE
        LEFT JOIN LATERAL (SELECT COUNT(*) AS count FROM community_comments WHERE post_id = p.id AND status = 'active' AND created_at >= NOW() - INTERVAL '7 days') c ON TRUE
        WHERE p.status = 'active'
        ORDER BY (COALESCE(v.count, 0) + COALESCE(l.count, 0) * 5 + COALESCE(c.count, 0) * 8) DESC, p.created_at DESC
        LIMIT 5`),
    ]);

    const counts = Object.fromEntries(channelCounts.rows.map((row) => [row.category, Number(row.count)]));

    return Response.json({
      authenticated: true,
      profile: {
        userId: user.id,
        displayName: user.displayName,
        school: user.school,
        grade: user.grade,
        bio: user.bio,
        avatar: user.avatar,
        avatarTone: user.avatarTone,
        verificationStatus: user.verificationStatus,
        role: user.role,
      },
      posts: posts.rows.map((row) => ({
        id: Number(row.id), author: row.display_name, school: row.school, time: relativeTime(row.created_at), avatar: row.avatar,
        avatarTone: row.avatar_tone, category: row.category, helpType: row.help_type || undefined, title: row.title, body: row.body,
        likes: Number(row.likes), comments: Number(row.comments), views: Number(row.views), ownedByCurrentUser: row.user_id === user.id,
        official: row.verification_status === "verified" && row.category === "园区新闻",
      })),
      comments: comments.rows.map((row) => ({
        id: Number(row.id), postId: Number(row.post_id), author: row.display_name, school: row.school, time: relativeTime(row.created_at),
        avatar: row.avatar, avatarTone: row.avatar_tone, body: row.body, likes: 0, replyTo: row.reply_to || undefined,
        authorLiked: row.user_id === row.post_user_id,
        ownedByCurrentUser: row.user_id === user.id,
      })),
      likeCounts: Object.fromEntries(likeCounts.rows.map((row) => [row.post_id, Number(row.count)])),
      commentCounts: Object.fromEntries(commentCounts.rows.map((row) => [row.post_id, Number(row.count)])),
      likedPostIds: liked.rows.map((row) => Number(row.post_id)),
      savedPostIds: saved.rows.map((row) => Number(row.post_id)),
      joinedEventIds: events.rows.map((row) => row.event_id),
      channelCounts: { all: Object.values(counts).reduce((sum, count) => sum + count, 0), ...counts },
      hotPosts: hotPosts.rows.map((row) => ({
        id: Number(row.id), title: row.title, category: row.category,
        views: Number(row.views), likes: Number(row.likes), comments: Number(row.comments), heat: Number(row.heat),
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireSessionUser(request);
    const payload = await request.json() as Record<string, unknown>;
    const action = cleanText(payload.action, 32);

    if (action === "profile" || action === "verification") {
      const displayName = cleanText(payload.displayName, 24);
      const school = cleanText(payload.school, 80);
      const grade = cleanText(payload.grade, 40);
      const bio = cleanText(payload.bio, 160);
      if (!displayName || (action === "verification" && !school)) return Response.json({ error: action === "verification" ? "申请认证时请填写昵称和学校。" : "请填写昵称。" }, { status: 400 });
      const avatar = Array.from(displayName)[0] || "同";
      await query(`UPDATE profiles SET display_name = $1, school = $2, grade = $3, bio = $4, avatar = $5,
        verification_status = CASE WHEN $6 THEN 'pending' ELSE verification_status END, updated_at = NOW() WHERE user_id = $7`,
        [displayName, school || "未填写院校", grade, bio, avatar, action === "verification", user.id]);
      return Response.json({ ok: true });
    }

    if (action === "post") {
      const category = cleanText(payload.category, 24);
      const helpType = cleanText(payload.helpType, 24);
      const title = cleanText(payload.title, 80);
      const body = cleanText(payload.body, 2000);
      if (!channels.has(category) || !title || !body) return Response.json({ error: "帖子内容不完整。" }, { status: 400 });
      const result = await query<{ id: string }>(`INSERT INTO community_posts (user_id, category, help_type, title, body)
        VALUES ($1, $2, $3, $4, $5) RETURNING id::text`, [user.id, category, category === "园区互助" && helpTypes.has(helpType) ? helpType : null, title, body]);
      await audit(user.id, "post.create", "post", result.rows[0]?.id || "unknown", { category });
      return Response.json({ ok: true }, { status: 201 });
    }

    if (action === "comment") {
      const postId = positiveInteger(payload.postId);
      const body = cleanText(payload.body, 1000);
      const replyTo = cleanText(payload.replyTo, 24);
      if (!postId || !body) return Response.json({ error: "评论内容不完整。" }, { status: 400 });
      const result = await query<{ id: string }>(`INSERT INTO community_comments (post_id, user_id, body, reply_to)
        SELECT id, $2, $3, $4 FROM community_posts WHERE id = $1 AND status = 'active'
        RETURNING id::text`, [postId, user.id, body, replyTo || null]);
      if (!result.rowCount) return Response.json({ error: "帖子不存在或已被处理。" }, { status: 404 });
      await audit(user.id, "comment.create", "comment", result.rows[0]?.id || "unknown", { postId });
      return Response.json({ ok: true }, { status: 201 });
    }

    if (action === "view") {
      const postId = positiveInteger(payload.postId);
      if (!postId) return Response.json({ error: "帖子不存在。" }, { status: 400 });
      const recorded = await query<{ counted: boolean }>(`INSERT INTO post_views (user_id, post_id)
        SELECT $1, id FROM community_posts WHERE id = $2 AND status = 'active'
        ON CONFLICT (user_id, post_id) DO UPDATE SET last_viewed_at = NOW()
        RETURNING (xmax = 0) AS counted`, [user.id, postId]);
      if (!recorded.rowCount) return Response.json({ error: "帖子不存在或已被处理。" }, { status: 404 });
      const count = await query<{ views: string }>("SELECT COUNT(*)::text AS views FROM post_views WHERE post_id = $1", [postId]);
      return Response.json({ ok: true, counted: recorded.rows[0]?.counted === true, views: Number(count.rows[0]?.views || 0) });
    }

    if (action === "like" || action === "save") {
      const postId = positiveInteger(payload.postId);
      if (!postId) return Response.json({ error: "帖子不存在。" }, { status: 400 });
      const post = await query("SELECT 1 FROM community_posts WHERE id = $1 AND status = 'active'", [postId]);
      if (!post.rowCount) return Response.json({ error: "帖子不存在或已被处理。" }, { status: 404 });
      const table = action === "like" ? "post_likes" : "post_saves";
      const inserted = await query(`INSERT INTO ${table} (user_id, post_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING post_id`, [user.id, postId]);
      if (!inserted.rowCount) await query(`DELETE FROM ${table} WHERE user_id = $1 AND post_id = $2`, [user.id, postId]);
      return Response.json({ ok: true, active: Boolean(inserted.rowCount) });
    }

    if (action === "deletePost") {
      const postId = positiveInteger(payload.postId);
      if (!postId) return Response.json({ error: "帖子不存在。" }, { status: 400 });
      const deleted = await query<{ id: string }>(`UPDATE community_posts SET status = 'deleted', updated_at = NOW()
        WHERE id = $1 AND user_id = $2 AND status = 'active' RETURNING id::text`, [postId, user.id]);
      if (!deleted.rowCount) return Response.json({ error: "只能删除自己发布且仍然公开的帖子。" }, { status: 403 });
      await audit(user.id, "post.delete", "post", String(postId), {});
      return Response.json({ ok: true });
    }

    if (action === "deleteComment") {
      const commentId = positiveInteger(payload.commentId);
      if (!commentId) return Response.json({ error: "评论不存在。" }, { status: 400 });
      const deleted = await query<{ id: string }>(`UPDATE community_comments SET status = 'deleted', updated_at = NOW()
        WHERE id = $1 AND user_id = $2 AND status = 'active' RETURNING id::text`, [commentId, user.id]);
      if (!deleted.rowCount) return Response.json({ error: "只能删除自己发布且仍然公开的评论。" }, { status: 403 });
      await audit(user.id, "comment.delete", "comment", String(commentId), {});
      return Response.json({ ok: true });
    }

    if (action === "event") {
      const eventId = positiveInteger(payload.eventId);
      if (!eventId) return Response.json({ error: "活动不存在。" }, { status: 400 });
      const inserted = await query("INSERT INTO event_registrations (user_id, event_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING event_id", [user.id, eventId]);
      if (!inserted.rowCount) await query("DELETE FROM event_registrations WHERE user_id = $1 AND event_id = $2", [user.id, eventId]);
      return Response.json({ ok: true, active: Boolean(inserted.rowCount) });
    }

    if (action === "report") {
      const entityType = payload.entityType === "comment" ? "comment" : "post";
      const entityId = positiveInteger(payload.entityId);
      const reason = cleanText(payload.reason, 40);
      const detail = cleanText(payload.detail, 500);
      if (!entityId || !["垃圾广告", "欺诈风险", "人身攻击", "隐私泄露", "不实信息", "其他"].includes(reason)) {
        return Response.json({ error: "请选择有效的举报原因。" }, { status: 400 });
      }
      const exists = entityType === "post"
        ? await query("SELECT 1 FROM community_posts WHERE id = $1 AND status = 'active'", [entityId])
        : await query("SELECT 1 FROM community_comments WHERE id = $1 AND status = 'active'", [entityId]);
      if (!exists.rowCount) return Response.json({ error: "内容不存在或已被处理。" }, { status: 404 });
      try {
        const result = await query<{ id: string }>(`INSERT INTO content_reports (reporter_user_id, entity_type, entity_id, reason, detail)
          VALUES ($1, $2, $3, $4, $5) RETURNING id::text`, [user.id, entityType, entityId, reason, detail]);
        await audit(user.id, "report.create", "report", result.rows[0]?.id || "unknown", { entityType, entityId, reason });
      } catch (error) {
        if ((error as { code?: string }).code === "23505") return Response.json({ error: "你已经举报过这条内容。" }, { status: 409 });
        throw error;
      }
      return Response.json({ ok: true }, { status: 201 });
    }

    if (action === "deletionRequest") {
      if (user.role === "admin") return Response.json({ error: "管理员账号不能从用户端申请注销，请先移交管理权限。" }, { status: 400 });
      const reason = cleanText(payload.reason, 300);
      try {
        const result = await query<{ id: string }>(`INSERT INTO account_deletion_requests (user_id, reason)
          VALUES ($1, $2) RETURNING id::text`, [user.id, reason]);
        await audit(user.id, "account.deletion.request", "account", user.id, { requestId: result.rows[0]?.id });
      } catch (error) {
        if ((error as { code?: string }).code === "23505") return Response.json({ error: "你的注销申请正在处理中。" }, { status: 409 });
        throw error;
      }
      return Response.json({ ok: true }, { status: 201 });
    }

    return Response.json({ error: "不支持的操作。" }, { status: 400 });
  } catch (error) {
    return errorResponse(error);
  }
}

async function audit(userId: string, action: string, entityType: string, entityId: string, detail: Record<string, unknown>) {
  await query("INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, detail) VALUES ($1, $2, $3, $4, $5::jsonb)", [userId, action, entityType, entityId, JSON.stringify(detail)]);
}

function positiveInteger(value: unknown) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 0;
}

function relativeTime(value: Date) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days} 天前` : new Date(value).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" });
}
