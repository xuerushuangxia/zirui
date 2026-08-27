# 黎安校际协作规范

## 分支模型

- `main`：唯一的稳定分支，对应可以发布到生产服务器的代码。
- `feature/姓名-功能`：新功能，例如 `feature/zhangsan-market-filter`。
- `fix/姓名-问题`：缺陷修复，例如 `fix/lisi-login-button`。
- `docs/姓名-内容`：文档修改。

每位合作人应为每项任务新建分支，不长期共用一个个人分支。一个分支只处理一类修改，完成并合并后即可删除。

## 标准开发流程

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/姓名-功能
```

完成开发后，在 `self-hosted` 目录执行：

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
```

检查通过后提交并推送：

```bash
git add 具体文件
git commit -m "feat: 简要说明功能"
git push -u origin feature/姓名-功能
```

随后在 GitHub 创建 Pull Request，请另一位合作人审查。禁止直接向 `main` 推送开发中的代码。

## 合并要求

- 自动类型检查和生产构建必须通过。
- 至少一位其他合作人审查通过。
- 所有讨论已经解决。
- 数据库修改必须新增迁移文件，不能修改已经上线执行过的迁移。
- 不得提交 `.env`、SSH 私钥、短信密钥、数据库密码、真实用户数据或身份证件。
- 建议使用 Squash merge，让一个 Pull Request 在 `main` 中对应一个清晰提交。

## 正式发布

合并到 `main` 不会自动上云。负责人确认版本后：

1. 在 `main` 最新稳定提交创建版本标签，例如 `v0.2.0`。
2. 打开 GitHub Actions 的“发布生产环境”。
3. 输入该版本标签或完整提交 SHA，并输入 `DEPLOY`。
4. 工作流会重新检查、构建、部署，并访问线上健康检查接口。

生产环境发布失败时，不继续反复重试未知版本；先查看失败日志，修复后重新走 Pull Request。
