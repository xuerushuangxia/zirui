# 黎安校际独立服务器部署

该版本不依赖 GPT 登录或 GPT 托管，适用于一台安装了 Docker 与 Docker Compose 的 Linux 服务器。

## 上线前准备

1. 一台建议至少 2 核 CPU、2 GB 内存的 Linux 服务器。
2. 一个已经解析到服务器公网 IP 的域名。
3. 开放服务器的 80 与 443 端口。
4. 确定首位管理员的手机号。

## 配置并启动

```bash
cp .env.example .env
openssl rand -base64 32
openssl rand -hex 32
```

把生成结果分别填入 `.env` 的 `PII_ENCRYPTION_KEY` 和 `SESSION_PEPPER`，同时配置域名、数据库密码、管理员手机号、运营主体名称和隐私联系方式。随后运行：

```bash
docker compose up -d --build
docker compose ps
```

数据库迁移会在应用启动时自动执行。Caddy 会为已正确解析的域名自动申请 HTTPS 证书。

## 创建管理员

访问 `https://你的域名/auth`，使用 `.env` 中 `ADMIN_BOOTSTRAP_PHONE` 对应的手机号完成第一次注册。该账号会自动成为管理员，之后可以访问 `/admin`。

## 日常维护

```bash
docker compose logs -f app
docker compose pull
docker compose up -d --build
```

请定期备份 `postgres_data` 数据卷，并把 `.env` 单独保存在安全位置。`PII_ENCRYPTION_KEY` 丢失后，已加密的手机号以及用户主动补充的认证资料将无法恢复。

## 短信验证码

当前版本已经支持手机号唯一注册和密码登录。短信验证码需要另行接入腾讯云短信、阿里云短信或其他合规服务商；接入前手机号只作为注册标识，无法证明号码归属。
