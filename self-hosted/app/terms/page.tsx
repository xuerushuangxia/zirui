import styles from "../legal.module.css";

export default function TermsPage() {
  return <main className={styles.page}><article className={styles.article}><a className={styles.brand} href="/auth"><span>黎</span>黎安校际</a><h1>社区公约</h1><p className={styles.updated}>适用于黎安校际独立服务器版本</p><h2>账号使用</h2><p>用户使用本人手机号注册，不冒用他人账号，不批量注册或转售账号。姓名、学号无需在注册时提供；如以后申请校园认证，应提交本人真实资料。注册和基础社区功能免费。</p><h2>友善与安全</h2><ul><li>尊重不同学校、专业、地域和个人，不进行侮辱、骚扰或歧视。</li><li>不发布违法内容、虚假消息、诈骗、恶意营销或侵犯他人权益的信息。</li><li>不公开本人或他人的完整学号、手机号、住址、证件与私密聊天记录。</li><li>交友、拼车、二手交易和线下活动应优先选择园区公共场所，并自行判断风险。</li></ul><h2>内容管理</h2><p>管理员可以依据社区公约编辑、隐藏或删除违规内容，暂停存在风险的账号。所有后台修改会记录操作者、时间与对象，防止无痕滥用。</p><h2>申诉与更正</h2><p>用户对认证、内容处理或账号状态有异议时，可通过管理员渠道提交说明和更正申请。</p><a className={styles.back} href="/auth">返回注册登录</a></article></main>;
}
