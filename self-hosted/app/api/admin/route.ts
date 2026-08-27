import { assertSameOrigin, errorResponse, HttpError, requestIpHash, requireAdmin } from "@/lib/auth";
import { query, transaction } from "@/lib/db";
import { decryptPii, encryptPii, keyedHash } from "@/lib/security";
import { cleanText, normalizePhone, normalizeStudentId } from "@/lib/validation";

export const dynamic = "force-dynamic";

type UserRow = {
  id: string; phone_cipher: string; student_id_cipher: string | null; real_name_cipher: string | null; role: "user" | "admin";
  status: "active" | "suspended"; created_at: Date; last_login_at: Date | null; display_name: string; school: string;
  grade: string; verification_status: "pending" | "verified" | "rejected";
};

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const [stats, users, posts, comments, reports, deletionRequests, audits] = await Promise.all([
      query<{ users: string; active_users: string; posts: string; comments: string; views: string; today_users: string; pending_reports: string; pending_deletions: string }>(`SELECT
        (SELECT COUNT(*) FROM accounts)::text AS users,
        (SELECT COUNT(*) FROM accounts WHERE status = 'active')::text AS active_users,
        (SELECT COUNT(*) FROM community_posts WHERE status = 'active')::text AS posts,
        (SELECT COUNT(*) FROM community_comments WHERE status = 'active')::text AS comments,
        (SELECT COUNT(*) FROM post_views)::text AS views,
        (SELECT COUNT(*) FROM accounts WHERE created_at >= CURRENT_DATE)::text AS today_users,
        (SELECT COUNT(*) FROM content_reports WHERE status = 'pending')::text AS pending_reports,
        (SELECT COUNT(*) FROM account_deletion_requests WHERE status = 'pending')::text AS pending_deletions`),
      query<UserRow>(`SELECT a.id, a.phone_cipher, a.student_id_cipher, a.real_name_cipher, a.role, a.status, a.created_at, a.last_login_at,
        p.display_name, p.school, p.grade, p.verification_status FROM accounts a JOIN profiles p ON p.user_id = a.id
        ORDER BY a.created_at DESC LIMIT 200`),
      query<{ id: string; author: string; category: string; title: string; body: string; status: string; created_at: Date; comments: string; likes: string; views: string }>(`SELECT p.id::text, pr.display_name AS author, p.category, p.title, p.body, p.status, p.created_at,
        (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id AND c.status = 'active')::text AS comments,
        (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id)::text AS likes,
        (SELECT COUNT(*) FROM post_views v WHERE v.post_id = p.id)::text AS views
        FROM community_posts p JOIN profiles pr ON pr.user_id = p.user_id ORDER BY p.created_at DESC LIMIT 200`),
      query<{ id: string; post_id: string; author: string; body: string; status: string; created_at: Date }>(`SELECT c.id::text, c.post_id::text, p.display_name AS author, c.body, c.status, c.created_at
        FROM community_comments c JOIN profiles p ON p.user_id = c.user_id ORDER BY c.created_at DESC LIMIT 200`),
      query<{ id: string; reporter: string; entity_type: "post" | "comment"; entity_id: string; reason: string; detail: string; status: string; resolution: string; created_at: Date }>(`SELECT r.id::text, p.display_name AS reporter, r.entity_type, r.entity_id::text, r.reason, r.detail, r.status, r.resolution, r.created_at
        FROM content_reports r JOIN profiles p ON p.user_id = r.reporter_user_id ORDER BY (r.status = 'pending') DESC, r.created_at DESC LIMIT 200`),
      query<{ id: string; user_id: string; display_name: string; school: string; reason: string; status: string; created_at: Date }>(`SELECT d.id::text, d.user_id, p.display_name, p.school, d.reason, d.status, d.created_at
        FROM account_deletion_requests d JOIN profiles p ON p.user_id = d.user_id ORDER BY (d.status = 'pending') DESC, d.created_at DESC LIMIT 100`),
      query<{ id: string; actor: string | null; action: string; entity_type: string; entity_id: string; detail: Record<string, unknown>; created_at: Date }>(`SELECT l.id::text, p.display_name AS actor, l.action, l.entity_type, l.entity_id, l.detail, l.created_at
        FROM audit_logs l LEFT JOIN profiles p ON p.user_id = l.actor_user_id ORDER BY l.created_at DESC LIMIT 200`),
    ]);

    const summary = stats.rows[0];
    return Response.json({
      stats: {
        users: Number(summary?.users || 0), activeUsers: Number(summary?.active_users || 0), posts: Number(summary?.posts || 0),
        comments: Number(summary?.comments || 0), views: Number(summary?.views || 0), todayUsers: Number(summary?.today_users || 0),
        pendingReports: Number(summary?.pending_reports || 0), pendingDeletions: Number(summary?.pending_deletions || 0),
      },
      users: users.rows.map((row) => ({
        id: row.id, phone: decryptPii(row.phone_cipher), studentId: row.student_id_cipher ? decryptPii(row.student_id_cipher) : null,
        realName: row.real_name_cipher ? decryptPii(row.real_name_cipher) : null,
        role: row.role, status: row.status, createdAt: row.created_at, lastLoginAt: row.last_login_at, displayName: row.display_name,
        school: row.school, grade: row.grade, verificationStatus: row.verification_status,
      })),
      posts: posts.rows.map((row) => ({ ...row, comments: Number(row.comments), likes: Number(row.likes), views: Number(row.views) })),
      comments: comments.rows,
      reports: reports.rows,
      deletionRequests: deletionRequests.rows,
      audits: audits.rows,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin(request);
    const payload = await request.json() as Record<string, unknown>;
    const entity = cleanText(payload.entity, 20);
    const id = cleanText(payload.id, 80);
    if (!id) return Response.json({ error: "缺少数据编号。" }, { status: 400 });

    if (entity === "user") {
      const realName = cleanText(payload.realName, 20);
      const phone = normalizePhone(payload.phone);
      const studentId = normalizeStudentId(payload.studentId);
      const displayName = cleanText(payload.displayName, 24);
      const school = cleanText(payload.school, 80);
      const grade = cleanText(payload.grade, 40);
      const role = payload.role === "admin" ? "admin" : "user";
      const status = payload.status === "suspended" ? "suspended" : "active";
      const verificationStatus = ["verified", "rejected"].includes(String(payload.verificationStatus)) ? String(payload.verificationStatus) : "pending";
      if (!/^1[3-9]\d{9}$/.test(phone) || (studentId && !/^[A-Z0-9_-]{4,32}$/.test(studentId)) || !displayName) {
        return Response.json({ error: "用户资料格式不正确。" }, { status: 400 });
      }
      if (id === admin.id && (role !== "admin" || status !== "active")) {
        const count = await query<{ count: string }>("SELECT COUNT(*)::text AS count FROM accounts WHERE role = 'admin' AND status = 'active'");
        if (Number(count.rows[0]?.count || 0) <= 1) throw new HttpError(400, "不能停用或降级最后一个管理员账号。");
      }

      await transaction(async (client) => {
        await client.query(`UPDATE accounts SET phone_hash = $1, phone_cipher = $2, student_id_hash = $3, student_id_cipher = $4,
          real_name_cipher = $5, role = $6, status = $7, updated_at = NOW() WHERE id = $8`, [
          keyedHash(`phone:${phone}`), encryptPii(phone), studentId ? keyedHash(`student:${studentId}`) : null,
          studentId ? encryptPii(studentId) : null, realName ? encryptPii(realName) : null, role, status, id,
        ]);
        await client.query(`UPDATE profiles SET display_name = $1, school = $2, grade = $3, avatar = $4,
          verification_status = $5, updated_at = NOW() WHERE user_id = $6`, [displayName, school || "未填写院校", grade, Array.from(displayName)[0] || "同", verificationStatus, id]);
        await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, detail, ip_hash)
          VALUES ($1, 'admin.user.update', 'account', $2, $3::jsonb, $4)`, [admin.id, id, JSON.stringify({ role, status, verificationStatus }), requestIpHash(request)]);
      });
      return Response.json({ ok: true });
    }

    if (entity === "post") {
      const title = cleanText(payload.title, 80);
      const body = cleanText(payload.body, 2000);
      const category = cleanText(payload.category, 24);
      const status = ["hidden", "deleted"].includes(String(payload.status)) ? String(payload.status) : "active";
      if (!title || !body || !category) return Response.json({ error: "帖子内容不完整。" }, { status: 400 });
      await query("UPDATE community_posts SET title = $1, body = $2, category = $3, status = $4, updated_at = NOW() WHERE id = $5", [title, body, category, status, id]);
      await audit(admin.id, "admin.post.update", "post", id, { status, category }, request);
      return Response.json({ ok: true });
    }

    if (entity === "comment") {
      const body = cleanText(payload.body, 1000);
      const status = ["hidden", "deleted"].includes(String(payload.status)) ? String(payload.status) : "active";
      if (!body) return Response.json({ error: "评论内容不能为空。" }, { status: 400 });
      await query("UPDATE community_comments SET body = $1, status = $2, updated_at = NOW() WHERE id = $3", [body, status, id]);
      await audit(admin.id, "admin.comment.update", "comment", id, { status }, request);
      return Response.json({ ok: true });
    }

    if (entity === "report") {
      const status = payload.status === "dismissed" ? "dismissed" : "resolved";
      const resolution = cleanText(payload.resolution, 300);
      const report = await query<{ entity_type: "post" | "comment"; entity_id: string }>("SELECT entity_type, entity_id::text FROM content_reports WHERE id = $1", [id]);
      if (!report.rowCount) return Response.json({ error: "举报记录不存在。" }, { status: 404 });
      await transaction(async (client) => {
        await client.query("UPDATE content_reports SET status = $1, resolution = $2, resolved_by = $3, resolved_at = NOW() WHERE id = $4", [status, resolution, admin.id, id]);
        if (payload.hideContent === true && status === "resolved") {
          const target = report.rows[0];
          const table = target.entity_type === "post" ? "community_posts" : "community_comments";
          await client.query(`UPDATE ${table} SET status = 'hidden', updated_at = NOW() WHERE id = $1`, [target.entity_id]);
        }
        await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, detail, ip_hash)
          VALUES ($1, 'admin.report.resolve', 'report', $2, $3::jsonb, $4)`, [admin.id, id, JSON.stringify({ status, resolution, hideContent: payload.hideContent === true }), requestIpHash(request)]);
      });
      return Response.json({ ok: true });
    }

    if (entity === "deletion") {
      const status = payload.status === "cancelled" ? "cancelled" : "completed";
      const deletion = await query<{ user_id: string }>("SELECT user_id FROM account_deletion_requests WHERE id = $1", [id]);
      if (!deletion.rowCount) return Response.json({ error: "注销申请不存在。" }, { status: 404 });
      const deletionAccount = await query<{ role: "user" | "admin" }>("SELECT role FROM accounts WHERE id = $1", [deletion.rows[0].user_id]);
      if (deletionAccount.rows[0]?.role === "admin") throw new HttpError(400, "管理员账号不能直接注销，请先移交管理权限并降级为普通用户。");
      await transaction(async (client) => {
        await client.query("UPDATE account_deletion_requests SET status = $1, handled_by = $2, handled_at = NOW() WHERE id = $3", [status, admin.id, id]);
        if (status === "completed") {
          const deletedUserId = deletion.rows[0].user_id;
          await client.query(`UPDATE accounts SET phone_hash = $1, phone_cipher = $2, student_id_hash = $3, student_id_cipher = $4,
            real_name_cipher = $5, status = 'suspended', updated_at = NOW() WHERE id = $6 AND role <> 'admin'`, [
            keyedHash(`deleted-phone:${deletedUserId}`), encryptPii("已删除"), keyedHash(`deleted-student:${deletedUserId}`), encryptPii("已删除"), encryptPii("已注销用户"), deletedUserId,
          ]);
          await client.query("UPDATE profiles SET display_name = '已注销用户', school = '资料已删除', grade = '', bio = '', avatar = '注', verification_status = 'rejected', updated_at = NOW() WHERE user_id = $1", [deletedUserId]);
          await client.query("DELETE FROM sessions WHERE user_id = $1", [deletion.rows[0].user_id]);
        }
        await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, detail, ip_hash)
          VALUES ($1, 'admin.deletion.handle', 'account_deletion', $2, $3::jsonb, $4)`, [admin.id, id, JSON.stringify({ status, userId: deletion.rows[0].user_id }), requestIpHash(request)]);
      });
      return Response.json({ ok: true });
    }

    return Response.json({ error: "不支持的数据类型。" }, { status: 400 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return Response.json({ error: "手机号或选填学号已被其他账号使用。" }, { status: 409 });
    return errorResponse(error);
  }
}

async function audit(actorId: string, action: string, entityType: string, entityId: string, detail: Record<string, unknown>, request: Request) {
  await query("INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, detail, ip_hash) VALUES ($1, $2, $3, $4, $5::jsonb, $6)",
    [actorId, action, entityType, entityId, JSON.stringify(detail), requestIpHash(request)]);
}
