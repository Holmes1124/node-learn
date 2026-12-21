# 学习项目

一个 Express 博客 API：注册登录、文章、上传、鉴权、缓存和日志。

## v1 httpServer原生写法

## v2 express写法

- zod 数据校验
- 数据库 postgres
- ORM prisma
- 鉴权 jwt
- redis 缓存
- role 角色
- 上传 multer
- 请求次数限制 express-rate-limit
- 安全响应头 Helmet
- 测试 vitest + supertest
- 日志 pino ； Docker 会把容器的 stdout/stderr 收到宿主机上，用 docker compose logs -f api 就能看；要集中查日志再上采集和日志平台

## 环境要求

- Node.js 22+
- PostgreSQL 16
- Redis 7
- Docker（可选，用于一键部署）

## 环境变量

本机开发直接使用 `.env.example`。`npm run dev`、`npm start`、测试和 Prisma 都读取这份文件。

```env
CORS_ORIGIN=https://holmes1124.top
JWT_SECRET=dev-only-change-me
PORT=3000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/blog
REDIS_URL=redis://localhost:6379
LOG_LEVEL=info
```

| 变量                | 说明                                                                  |
| ------------------- | --------------------------------------------------------------------- |
| `PORT`              | HTTP 端口，默认 `3000`                                                |
| `JWT_SECRET`        | JWT 签名密钥，至少 16 个字符                                          |
| `CORS_ORIGIN`       | 允许跨域的前端源                                                      |
| `DATABASE_URL`      | 本机 Node 连接 PostgreSQL 的地址，开发时用 `localhost`                |
| `REDIS_URL`         | 本机 Node 连接 Redis 的地址，开发时用 `localhost`                     |
| `LOG_LEVEL`         | 日志级别，默认 `info`                                                 |
| `POSTGRES_PASSWORD` | 给 Docker Compose 用，写在服务器 `.env` 里；本机 `npm run dev` 不读它 |

`.env.example` 里的 `localhost` 只给宿主机上的 Node 用。Docker 容器里的 API 会改连 Compose 服务名 `db` 和 `redis`。

## 本地开发

本机开发时，应用用 `npm run dev` 跑在宿主机上，PostgreSQL 和 Redis 各自单独起容器，端口映射到 `5432` 和 `6379`。整套 `docker compose` 留给部署使用。

```bash
docker run -d --name node-learn-dev-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=blog \
  -p 5432:5432 \
  postgres:16

docker run -d --name node-learn-dev-redis \
  -p 6379:6379 \
  redis:7
```

确认两个容器都起来后再安装依赖、执行迁移并启动：

```bash

npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

服务地址：`http://localhost:3000`

常用脚本：

```bash
npm run build    # 编译 TypeScript 到 dist/
npm start        # 运行编译后的服务
npm test         # 运行测试
```

## Docker 部署

在项目根目录执行：

```bash
docker compose up --build -d
```

Compose 会启动三个服务：

- `api`：应用，启动时自动执行 `prisma migrate deploy`
- `db`：PostgreSQL 16
- `redis`：Redis 7

健康检查通过后访问：`http://localhost:3000/health`

如果本机 `3000` 已被占用：

```bash
API_PORT=3001 docker compose up --build -d
```

常用命令：

```bash
docker compose ps
docker compose logs -f api
docker compose down
```

数据和上传文件会分别保存在 `pgdata`、`uploads` 卷里。`docker compose down` 会停容器，数据还在；需要连数据一起清掉时用：

```bash
docker compose down -v
```

## 腾讯云部署

当前服务器是 TencentOS，登录用户是 `root`。部署目录为 `/root/node-learn`。

访问地址：

```text
http://服务器公网IP:3000
http://服务器公网IP:3000/health
```

`https://holmes1124.top` 是文档站域名，不是这个 API。`CORS_ORIGIN` 只表示允许哪个前端来调接口。

### 1. 服务器准备

安装 Docker、Compose 和 Git 后确认：

```bash
docker version
docker compose version
git --version
```

安全组需要放行 `3000`。如果入站规则已经是 IPv4 `ALL` 允许，就不用再单独加。

### 2. 准备 GitHub Actions 的 SSH 密钥

在本机生成专用密钥，并把公钥放到服务器：

```bash
ssh-keygen -t ed25519 -C "github-actions-node-learn" -f ~/.ssh/node-learn-deploy -N ""
ssh-copy-id -i ~/.ssh/node-learn-deploy.pub root@服务器公网IP
ssh -i ~/.ssh/node-learn-deploy root@服务器公网IP
```

公钥会写入服务器的 `/root/.ssh/authorized_keys`。GitHub 里只保存私钥。

### 3. 配置 GitHub Secrets

打开仓库 **Settings → Secrets and variables → Actions → Repository secrets**，新增：

| Secret            | 说明                                                             |
| ----------------- | ---------------------------------------------------------------- |
| `SSH_HOST`        | 服务器公网 IP                                                    |
| `SSH_USER`        | `root`                                                           |
| `SSH_PRIVATE_KEY` | `~/.ssh/node-learn-deploy` 的完整私钥，包含 `BEGIN` / `END` 头尾 |

### 4. 在服务器创建生产 `.env`

这份文件不会进 Git，需要手动创建：

```bash
mkdir -p /root/node-learn
cat > /root/node-learn/.env <<'EOF'
JWT_SECRET=至少16位的强密钥
CORS_ORIGIN=https://holmes1124.top
POSTGRES_PASSWORD=postgres
EOF
chmod 600 /root/node-learn/.env
```

不要把本机开发用的 `DATABASE_URL=...localhost...` 写进服务器 `.env`。Compose 会让 API 容器连接 `db` 和 `redis`。

如果目录里先有了 `.env`，部署脚本会先把仓库 clone 到临时目录，再同步代码，并保留这份 `.env`。

### 5. 发布

普通推 `main` 不会自动部署。先提交并推送代码：

```bash
git push
```

再执行：

```bash
yarn release
```

`yarn release` 会提交并推送 `.release`。GitHub Actions 发现这个文件变化后，先跑测试，再 SSH 到服务器更新代码并执行：

```bash
docker compose up --build -d
```

进度看仓库的 Actions 页面。成功后访问：

```bash
curl http://服务器公网IP:3000/health
```

## 接口

| 方法     | 路径                 | 说明                            |
| -------- | -------------------- | ------------------------------- |
| `GET`    | `/health`            | 健康检查                        |
| `POST`   | `/auth/register`     | 注册，返回用户信息和 JWT        |
| `POST`   | `/auth/login`        | 登录，返回用户信息和 JWT        |
| `GET`    | `/posts`             | 已发布文章列表                  |
| `GET`    | `/posts/:slug`       | 已发布文章详情                  |
| `POST`   | `/posts`             | 创建文章，需登录                |
| `PATCH`  | `/posts/:id`         | 更新文章，作者或管理员          |
| `DELETE` | `/posts/:id`         | 删除文章，作者或管理员          |
| `POST`   | `/uploads`           | 上传文件，字段名 `file`，需登录 |
| `GET`    | `/uploads/:filename` | 访问已上传文件                  |

需要登录的接口在请求头带上：

```http
Authorization: Bearer <token>
```
