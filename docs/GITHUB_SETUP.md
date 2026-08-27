# GitHub 仓库首次配置

## 推荐仓库设置

- 仓库名：`lianxiaoji`
- 初期可见性：Private
- 默认分支：`main`
- 合并方式：只开启 Squash merging
- 删除已合并分支：开启

## main 分支保护

在 Settings → Branches / Rulesets 中为 `main` 添加规则：

- 必须通过 Pull Request 合并
- 至少 1 人批准
- 必须解决全部讨论
- 必须通过状态检查“网页类型检查与生产构建”
- 禁止 force push
- 禁止删除 `main`
- 管理员也遵循规则

## 合作人权限

在 Settings → Collaborators 中邀请合作人，给予 Write 权限即可。不要共享 GitHub 密码、服务器账号或 SSH 私钥。每个人使用自己的 GitHub 账号和功能分支。

## 生产环境 Secrets

在 Settings → Environments 中创建 `production` 环境，再配置：

- `PRODUCTION_HOST`：服务器地址
- `PRODUCTION_USER`：专用部署用户，不建议长期使用 root
- `PRODUCTION_SSH_KEY`：专用部署私钥
- `PRODUCTION_KNOWN_HOSTS`：服务器 SSH 主机公钥记录

建议为 `production` 环境配置负责人审核。应用运行所需的数据库密码、加密密钥和短信密钥继续只保存在服务器 `/opt/lian-xiaoji/.env`，不要放进 GitHub。

## 版本号

使用 `v主版本.次版本.修订号`：

- `v0.2.0`：增加一组向后兼容的新功能
- `v0.2.1`：缺陷修复
- `v1.0.0`：首个正式稳定版本
