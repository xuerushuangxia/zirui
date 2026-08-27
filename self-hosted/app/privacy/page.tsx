import styles from "../legal.module.css";

export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  const operator = process.env.OPERATOR_NAME || "上线前待填写运营主体";
  const contact = process.env.PRIVACY_CONTACT || "上线前待填写联系方式";
  return <main className={styles.page}><article className={styles.article}><a className={styles.brand} href="/auth"><span>黎</span>黎安校际</a><h1>隐私说明</h1><p className={styles.updated}>更新日期：2026 年 8 月 27 日</p><h2>运营主体与联系方式</h2><p>个人信息处理者：{operator}<br />隐私问题与个人权利申请：{contact}</p><h2>我们收集哪些信息</h2><p>注册时仅要求提供手机号和密码。所在院校为选填资料；姓名和学号不属于注册必填信息，仅在用户以后主动申请校园认证时收集。</p><h2>如何保护信息</h2><ul><li>密码只保存不可逆的慢速哈希结果，不保存明文密码。</li><li>手机号以及用户主动补充的姓名、学号使用独立密钥加密保存，并以加密摘要完成必要的唯一性校验。</li><li>管理员查看或修改敏感资料会写入操作日志。</li><li>登录会话使用 HttpOnly Cookie，降低脚本窃取风险。</li></ul><h2>信息使用与保存</h2><p>社区不会出售账号或校园资料，也不会将这些信息用于商业广告画像。必要账号资料在账号存续期间保存；用户可通过上方联系方式申请查阅、更正、停用或删除账号。删除申请完成后，将在 30 日内清理可识别的注册资料；为履行安全审计义务，去标识化操作日志最长保留 180 日。</p><h2>公开内容</h2><p>用户主动发布的帖子、评论、显示昵称、院校和个人介绍属于社区公开内容。请勿在公开内容中填写本人或他人的电话、住址、完整学号或证件照片。</p><a className={styles.back} href="/auth">返回注册登录</a></article></main>;
}
