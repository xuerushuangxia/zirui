"use client";

import { FormEvent, useState } from "react";
import styles from "./auth.module.css";

const schools = ["中国传媒大学", "北京体育大学", "中央民族大学", "天津大学", "北京邮电大学", "其他入驻院校"];

export default function AuthPage() {
  const [mode, setMode] = useState<"register" | "login">("register");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json() as { error?: string; role?: string };
      if (!response.ok) throw new Error(result.error || "提交失败，请稍后重试");
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href = next?.startsWith("/") && !next.startsWith("//") ? next : result.role === "admin" ? "/admin" : "/";
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "提交失败，请稍后重试");
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.brandPanel}>
        <a className={styles.brand} href="/auth"><span className={styles.logo}>黎</span><span>黎安校际</span></a>
        <div className={styles.brandCopy}><small>LI&apos;AN INTERCAMPUS</small><h1>简单注册，<br />进入黎安的校园社区。</h1><p>园区动态、互助、社团、活动与跨校交流，从一条真实的分享开始。</p></div>
        <div className={styles.securityNote}><span>✓</span><p><strong>少收集，更安心</strong><small>注册只需要手机号和密码，院校资料可以稍后再完善。</small></p></div>
      </section>

      <section className={styles.formPanel}>
        <div className={styles.mobileBrand}><span className={styles.logo}>黎</span><strong>黎安校际</strong></div>
        <div className={styles.formCard}>
          <header><span>{mode === "register" ? "加入黎安校园社区" : "欢迎回到黎安校际"}</span><h2>{mode === "register" ? "注册账号" : "登录账号"}</h2><p>{mode === "register" ? "只需手机号和密码，注册后即可使用。" : "使用注册手机号和密码登录。"}</p></header>
          <div className={styles.tabs}><button className={mode === "register" ? styles.active : ""} onClick={() => { setMode("register"); setError(""); }}>注册</button><button className={mode === "login" ? styles.active : ""} onClick={() => { setMode("login"); setError(""); }}>登录</button></div>
          <form onSubmit={submit}>
            {mode === "register" && <>
              <label><span>所在院校 <small>选填</small></span><select name="school" defaultValue=""><option value="">暂不填写</option>{schools.map((school) => <option key={school}>{school}</option>)}</select></label>
            </>}
            <label><span>手机号</span><input name="phone" required inputMode="numeric" pattern="1[3-9][0-9]{9}" maxLength={11} autoComplete="tel" placeholder="11 位中国大陆手机号" /></label>
            <label><span>密码</span><input name="password" required type="password" minLength={8} maxLength={72} autoComplete={mode === "register" ? "new-password" : "current-password"} placeholder="至少 8 位，同时包含字母和数字" /></label>
            {mode === "register" && <label className={styles.consent}><input name="consent" type="checkbox" required /><span>我已阅读并同意<a href="/terms" target="_blank">社区公约</a>与<a href="/privacy" target="_blank">隐私说明</a>。</span></label>}
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button className={styles.submit} type="submit" disabled={loading}>{loading ? "正在处理…" : mode === "register" ? "注册并进入社区" : "登录"}</button>
          </form>
          <footer>手机号仅用于登录与安全通知；短信验证码将在接入短信服务商后启用。</footer>
        </div>
      </section>
    </main>
  );
}
