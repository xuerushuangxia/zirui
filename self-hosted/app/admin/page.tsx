"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import styles from "./admin.module.css";

type AdminData = {
  stats: { users: number; activeUsers: number; posts: number; comments: number; views: number; todayUsers: number; pendingReports: number; pendingDeletions: number };
  users: AdminUser[];
  posts: AdminPost[];
  comments: AdminComment[];
  reports: ContentReport[];
  deletionRequests: DeletionRequest[];
  audits: AuditLog[];
};
type AdminUser = { id: string; phone: string; studentId: string | null; realName: string | null; role: "user" | "admin"; status: "active" | "suspended"; createdAt: string; lastLoginAt: string | null; displayName: string; school: string; grade: string; verificationStatus: "pending" | "verified" | "rejected" };
type AdminPost = { id: string; author: string; category: string; title: string; body: string; status: "active" | "hidden" | "deleted"; created_at: string; comments: number; likes: number; views: number };
type AdminComment = { id: string; post_id: string; author: string; body: string; status: "active" | "hidden" | "deleted"; created_at: string };
type ContentReport = { id: string; reporter: string; entity_type: "post" | "comment"; entity_id: string; reason: string; detail: string; status: "pending" | "resolved" | "dismissed"; resolution: string; created_at: string };
type DeletionRequest = { id: string; user_id: string; display_name: string; school: string; reason: string; status: "pending" | "completed" | "cancelled"; created_at: string };
type AuditLog = { id: string; actor: string | null; action: string; entity_type: string; entity_id: string; detail: Record<string, unknown>; created_at: string };

export default function AdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<"overview" | "users" | "posts" | "comments" | "reports" | "deletions" | "audit">("overview");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ type: "user"; value: AdminUser } | { type: "post"; value: AdminPost } | { type: "comment"; value: AdminComment } | null>(null);
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/admin", { cache: "no-store" });
    if (response.status === 401) return void (window.location.href = "/auth?next=%2Fadmin");
    if (response.status === 403) return void (window.location.href = "/");
    const result = await response.json() as AdminData & { error?: string };
    if (!response.ok) throw new Error(result.error || "后台数据加载失败");
    setData(result);
  }

  useEffect(() => { void load().catch((error) => setMessage(error.message)); }, []);

  const filteredUsers = useMemo(() => data?.users.filter((user) => `${user.realName}${user.phone}${user.studentId}${user.school}${user.displayName}`.toLowerCase().includes(query.toLowerCase())) || [], [data, query]);
  const filteredPosts = useMemo(() => data?.posts.filter((post) => `${post.title}${post.body}${post.author}${post.category}`.toLowerCase().includes(query.toLowerCase())) || [], [data, query]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    const response = await fetch("/api/admin", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, entity: editing.type, id: editing.value.id }) });
    const result = await response.json() as { error?: string };
    if (!response.ok) return setMessage(result.error || "保存失败");
    setEditing(null);
    setMessage("修改已保存，并记录到操作日志");
    await load();
  }

  async function moderate(entity: "report" | "deletion", id: string, payload: Record<string, unknown>) {
    const response = await fetch("/api/admin", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ entity, id, ...payload }) });
    const result = await response.json() as { error?: string };
    if (!response.ok) return setMessage(result.error || "处理失败");
    setMessage("处理结果已保存，并记录到操作日志");
    await load();
  }

  if (!data) return <main className={styles.loading}><span>黎</span><strong>{message || "正在载入管理后台…"}</strong></main>;

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar}>
        <a className={styles.brand} href="/admin"><span>黎</span><strong>黎安校际<small>管理后台</small></strong></a>
        <nav>{[
          ["overview", "数据概览", "◫"], ["users", "用户管理", "人"], ["posts", "帖子管理", "帖"], ["comments", "评论管理", "评"], ["reports", "举报处理", "举"], ["deletions", "注销申请", "销"], ["audit", "操作记录", "记"],
        ].map(([key, label, icon]) => <button key={key} className={tab === key ? styles.active : ""} onClick={() => setTab(key as typeof tab)}><i>{icon}</i>{label}</button>)}</nav>
        <div className={styles.sideFoot}><a href="/">返回社区</a><button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.href = "/auth"; }}>退出后台</button></div>
      </aside>

      <section className={styles.content}>
        <header><div><span>LI&apos;AN CAMPUS CONTROL</span><h1>{({ overview: "数据概览", users: "用户管理", posts: "帖子管理", comments: "评论管理", reports: "举报处理", deletions: "注销申请", audit: "操作记录" })[tab]}</h1></div><div className={styles.headerActions}>{!["overview", "audit", "reports", "deletions"].includes(tab) && <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索当前数据…" />}<button onClick={() => void load()}>刷新数据</button></div></header>
        {message && <button className={styles.message} onClick={() => setMessage("")}>{message} ×</button>}

        {tab === "overview" && <>
          <div className={styles.stats}>
            <article><span>注册用户</span><strong>{data.stats.users}</strong><small>今日新增 {data.stats.todayUsers}</small></article>
            <article><span>正常账号</span><strong>{data.stats.activeUsers}</strong><small>{data.stats.users - data.stats.activeUsers} 个已暂停</small></article>
            <article><span>公开帖子</span><strong>{data.stats.posts}</strong><small>社区有效内容</small></article>
            <article><span>公开评论</span><strong>{data.stats.comments}</strong><small>讨论互动总量</small></article>
            <article><span>真实浏览</span><strong>{data.stats.views}</strong><small>按登录账号去重</small></article>
            <article><span>待处理举报</span><strong>{data.stats.pendingReports}</strong><small>需要管理员复核</small></article>
            <article><span>注销申请</span><strong>{data.stats.pendingDeletions}</strong><small>待确认账号请求</small></article>
          </div>
          <div className={styles.overviewGrid}><section><div className={styles.sectionTitle}><h2>最近注册用户</h2><button onClick={() => setTab("users")}>查看全部</button></div><div className={styles.compactList}>{data.users.slice(0, 6).map((user) => <button key={user.id} onClick={() => setEditing({ type: "user", value: user })}><span>{user.displayName.slice(0, 1)}</span><div><strong>{user.realName ? `${user.realName} · ` : ""}{user.displayName}</strong><small>{user.school} · {user.phone}</small></div><em>{statusText(user.verificationStatus)}</em></button>)}</div></section><section><div className={styles.sectionTitle}><h2>最近操作</h2><button onClick={() => setTab("audit")}>查看日志</button></div><div className={styles.auditMini}>{data.audits.slice(0, 7).map((log) => <div key={log.id}><i /><p><strong>{log.actor || "系统"}</strong> {actionText(log.action)}<small>{formatTime(log.created_at)}</small></p></div>)}</div></section></div>
        </>}

        {tab === "users" && <div className={styles.tableCard}><table><thead><tr><th>用户</th><th>账号信息</th><th>院校</th><th>认证</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody>{filteredUsers.map((user) => <tr key={user.id}><td><strong>{user.realName || "未填写姓名"}</strong><small>{user.displayName}</small></td><td><span>{user.phone}</span><small>{user.studentId ? `学号 ${user.studentId}` : "未填写学号"}</small></td><td>{user.school}<small>{user.grade || "未填写年级"}</small></td><td><b className={`${styles.badge} ${styles[user.verificationStatus]}`}>{statusText(user.verificationStatus)}</b></td><td>{user.role === "admin" ? "管理员" : "普通用户"}</td><td><b className={`${styles.badge} ${styles[user.status]}`}>{user.status === "active" ? "正常" : "已暂停"}</b></td><td><button onClick={() => setEditing({ type: "user", value: user })}>编辑</button></td></tr>)}</tbody></table></div>}

        {tab === "posts" && <div className={styles.tableCard}><table><thead><tr><th>帖子</th><th>作者</th><th>板块</th><th>互动</th><th>状态</th><th>发布时间</th><th>操作</th></tr></thead><tbody>{filteredPosts.map((post) => <tr key={post.id}><td className={styles.titleCell}><strong>{post.title}</strong><small>{post.body}</small></td><td>{post.author}</td><td>{post.category}</td><td>{post.views} 浏览 · {post.likes} 赞 · {post.comments} 评</td><td><b className={`${styles.badge} ${styles[post.status]}`}>{contentStatus(post.status)}</b></td><td>{formatTime(post.created_at)}</td><td><button onClick={() => setEditing({ type: "post", value: post })}>编辑</button></td></tr>)}</tbody></table></div>}

        {tab === "comments" && <div className={styles.tableCard}><table><thead><tr><th>评论内容</th><th>作者</th><th>帖子编号</th><th>状态</th><th>发布时间</th><th>操作</th></tr></thead><tbody>{data.comments.map((comment) => <tr key={comment.id}><td className={styles.titleCell}><strong>{comment.body}</strong></td><td>{comment.author}</td><td>#{comment.post_id}</td><td><b className={`${styles.badge} ${styles[comment.status]}`}>{contentStatus(comment.status)}</b></td><td>{formatTime(comment.created_at)}</td><td><button onClick={() => setEditing({ type: "comment", value: comment })}>编辑</button></td></tr>)}</tbody></table></div>}

        {tab === "reports" && <div className={styles.tableCard}><table><thead><tr><th>举报原因</th><th>举报人</th><th>目标内容</th><th>补充说明</th><th>状态</th><th>时间</th><th>处理</th></tr></thead><tbody>{data.reports.map((report) => <tr key={report.id}><td><strong>{report.reason}</strong></td><td>{report.reporter}</td><td>{report.entity_type === "post" ? "帖子" : "评论"} #{report.entity_id}</td><td className={styles.titleCell}>{report.detail || "无"}</td><td><b className={`${styles.badge} ${styles[report.status]}`}>{reportStatus(report.status)}</b></td><td>{formatTime(report.created_at)}</td><td>{report.status === "pending" ? <div className={styles.rowActions}><button onClick={() => void moderate("report", report.id, { status: "resolved", hideContent: true, resolution: "内容已隐藏" })}>隐藏内容</button><button onClick={() => void moderate("report", report.id, { status: "dismissed", resolution: "复核后未发现违规" })}>驳回</button></div> : report.resolution}</td></tr>)}</tbody></table></div>}

        {tab === "deletions" && <div className={styles.tableCard}><table><thead><tr><th>申请人</th><th>院校</th><th>申请原因</th><th>状态</th><th>申请时间</th><th>处理</th></tr></thead><tbody>{data.deletionRequests.map((item) => <tr key={item.id}><td><strong>{item.display_name}</strong></td><td>{item.school}</td><td>{item.reason || "用户未填写"}</td><td><b className={`${styles.badge} ${styles[item.status]}`}>{deletionStatus(item.status)}</b></td><td>{formatTime(item.created_at)}</td><td>{item.status === "pending" ? <div className={styles.rowActions}><button onClick={() => void moderate("deletion", item.id, { status: "completed" })}>停用并退出</button><button onClick={() => void moderate("deletion", item.id, { status: "cancelled" })}>取消申请</button></div> : "已处理"}</td></tr>)}</tbody></table></div>}

        {tab === "audit" && <div className={styles.auditTable}>{data.audits.map((log) => <article key={log.id}><span>{log.actor?.slice(0, 1) || "系"}</span><div><strong>{log.actor || "系统"} · {actionText(log.action)}</strong><p>{log.entity_type} #{log.entity_id}</p><code>{JSON.stringify(log.detail)}</code></div><time>{formatTime(log.created_at)}</time></article>)}</div>}
      </section>

      {editing && <div className={styles.backdrop} onMouseDown={() => setEditing(null)}><section className={styles.editor} onMouseDown={(event) => event.stopPropagation()}><header><div><span>修改将被记录</span><h2>{editing.type === "user" ? "编辑用户" : editing.type === "post" ? "编辑帖子" : "编辑评论"}</h2></div><button onClick={() => setEditing(null)}>×</button></header><form onSubmit={save}>
        {editing.type === "user" && <UserEditor user={editing.value} />}
        {editing.type === "post" && <PostEditor post={editing.value} />}
        {editing.type === "comment" && <CommentEditor comment={editing.value} />}
        <div className={styles.editorActions}><button type="button" onClick={() => setEditing(null)}>取消</button><button type="submit">保存修改</button></div>
      </form></section></div>}
    </main>
  );
}

function UserEditor({ user }: { user: AdminUser }) { return <><div className={styles.formGrid}><label>真实姓名（选填）<input name="realName" defaultValue={user.realName || ""} /></label><label>显示昵称<input name="displayName" defaultValue={user.displayName} required /></label><label>手机号<input name="phone" defaultValue={user.phone} required /></label><label>学号（选填）<input name="studentId" defaultValue={user.studentId || ""} /></label><label className={styles.full}>所在院校（选填）<input name="school" defaultValue={user.school === "未填写院校" ? "" : user.school} /></label><label>年级<input name="grade" defaultValue={user.grade} /></label><label>认证状态<select name="verificationStatus" defaultValue={user.verificationStatus}><option value="pending">待审核</option><option value="verified">已认证</option><option value="rejected">已驳回</option></select></label><label>角色<select name="role" defaultValue={user.role}><option value="user">普通用户</option><option value="admin">管理员</option></select></label><label>账号状态<select name="status" defaultValue={user.status}><option value="active">正常</option><option value="suspended">暂停使用</option></select></label></div><p className={styles.warning}>手机号以及主动补充的姓名、学号会加密保存；后台修改会写入操作日志。</p></> }
function PostEditor({ post }: { post: AdminPost }) { return <div className={styles.formGrid}><label className={styles.full}>标题<input name="title" defaultValue={post.title} required /></label><label>板块<input name="category" defaultValue={post.category} required /></label><label>状态<select name="status" defaultValue={post.status}><option value="active">公开</option><option value="hidden">隐藏</option><option value="deleted">删除</option></select></label><label className={styles.full}>正文<textarea name="body" rows={7} defaultValue={post.body} required /></label></div> }
function CommentEditor({ comment }: { comment: AdminComment }) { return <div className={styles.formGrid}><label>状态<select name="status" defaultValue={comment.status}><option value="active">公开</option><option value="hidden">隐藏</option><option value="deleted">删除</option></select></label><label className={styles.full}>评论内容<textarea name="body" rows={6} defaultValue={comment.body} required /></label></div> }
function formatTime(value: string) { return new Date(value).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }); }
function statusText(status: string) { return status === "verified" ? "已认证" : status === "rejected" ? "已驳回" : "待审核"; }
function contentStatus(status: string) { return status === "active" ? "公开" : status === "hidden" ? "隐藏" : "已删除"; }
function reportStatus(status: string) { return status === "pending" ? "待处理" : status === "resolved" ? "已处理" : "已驳回"; }
function deletionStatus(status: string) { return status === "pending" ? "待处理" : status === "completed" ? "已完成" : "已取消"; }
function actionText(action: string) { return ({ "account.register": "注册账号", "account.password.reset": "重置密码", "admin.user.update": "修改用户", "admin.post.update": "修改帖子", "admin.comment.update": "修改评论", "admin.report.resolve": "处理举报", "admin.deletion.handle": "处理注销申请", "account.deletion.request": "申请注销账号", "report.create": "提交内容举报", "post.create": "发布帖子", "post.delete": "删除帖子", "comment.create": "发布评论", "comment.delete": "删除评论" } as Record<string, string>)[action] || action; }
