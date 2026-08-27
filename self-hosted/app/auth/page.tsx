"use client";

import { FormEvent, useEffect, useState } from "react";
import styles from "./auth.module.css";

const schools = ["中国传媒大学", "北京体育大学", "中央民族大学", "天津大学", "北京邮电大学", "其他入驻院校"];

export default function AuthPage() {
  const [mode, setMode] = useState<"register" | "login" | "reset-password">("register");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [phone, setPhone] = useState("");
  const [smsEnabled, setSmsEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/auth/sms-status", { cache: "no-store" })
      .then((response) => response.json())
      .then((result: { enabled?: boolean }) => setSmsEnabled(result.enabled === true))
      .catch(() => setSmsEnabled(false));
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  function changeMode(next: "register" | "login" | "reset-password") {
    setMode(next);
    setError("");
    setMessage("");
  }

  async function sendCode() {
    setError("");
    setMessage("");
    if (!/^1[3-9]\d{9}$/.test(phone)) return setError("请先填写正确的 11 位手机号。");
    setSendingCode(true);
    try {
      const response = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, purpose: mode === "register" ? "register" : "reset_password" }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "验证码发送失败");
      setCountdown(60);
      setMessage("验证码已发送，5 分钟内有效。");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "验证码发送失败");
    } finally {
      setSendingCode(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const endpoint = mode === "reset-password" ? "reset-password" : mode;
      const response = await fetch(`/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json() as { error?: string; role?: string };
      if (!response.ok) throw new Error(result.error || "提交失败，请稍后重试");
      if (mode === "reset-password") {
        setMode("login");
        setMessage("密码已重置，请使用新密码登录。");
        setLoading(false);
        return;
      }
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
          <header><span>{mode === "register" ? "加入黎安校园社区" : mode === "login" ? "欢迎回到黎安校际" : "通过已验证手机号找回账号"}</span><h2>{mode === "register" ? "注册账号" : mode === "login" ? "登录账号" : "重置密码"}</h2><p>{mode === "register" ? smsEnabled ? "验证手机号后注册，减少虚假账号。" : "短信服务开通前仍可使用手机号和密码注册。" : mode === "login" ? "使用注册手机号和密码登录。" : "获取短信验证码并设置一个新密码。"}</p></header>
          <div className={styles.tabs}><button className={mode === "register" ? styles.active : ""} onClick={() => changeMode("register")}>注册</button><button className={mode === "login" ? styles.active : ""} onClick={() => changeMode("login")}>登录</button></div>
          <form onSubmit={submit}>
            {mode === "register" && <>
              <label><span>所在院校 <small>选填</small></span><select name="school" defaultValue=""><option value="">暂不填写</option>{schools.map((school) => <option key={school}>{school}</option>)}</select></label>
            </>}
            <label><span>手机号</span><input name="phone" value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 11))} required inputMode="numeric" pattern="1[3-9][0-9]{9}" maxLength={11} autoComplete="tel" placeholder="11 位中国大陆手机号" /></label>
            {mode !== "login" && smsEnabled && <label><span>短信验证码</span><div className={styles.codeRow}><input name="smsCode" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" placeholder="6 位验证码" /><button type="button" onClick={() => void sendCode()} disabled={sendingCode || countdown > 0}>{sendingCode ? "发送中…" : countdown > 0 ? `${countdown} 秒` : "获取验证码"}</button></div></label>}
            <label><span>{mode === "reset-password" ? "新密码" : "密码"}</span><input name="password" required type="password" minLength={8} maxLength={72} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="至少 8 位，同时包含字母和数字" /></label>
            {mode === "register" && <label className={styles.consent}><input name="consent" type="checkbox" required /><span>我已阅读并同意<a href="/terms" target="_blank">社区公约</a>与<a href="/privacy" target="_blank">隐私说明</a>。</span></label>}
            {mode === "login" && smsEnabled && <button className={styles.textButton} type="button" onClick={() => changeMode("reset-password")}>忘记密码？通过短信重置</button>}
            {error && <p className={styles.error} role="alert">{error}</p>}
            {message && <p className={styles.success} role="status">{message}</p>}
            <button className={styles.submit} type="submit" disabled={loading}>{loading ? "正在处理…" : mode === "register" ? "验证并注册" : mode === "login" ? "登录" : "确认重置密码"}</button>
          </form>
          <footer>{smsEnabled ? "手机号仅用于登录、安全验证与密码找回；验证码不会公开展示。" : "手机号仅用于登录与安全通知；短信验证功能将在服务商审核通过后自动启用。"}</footer>
        </div>
      </section>
    </main>
  );
}
