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
- 日志 pino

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

| 变量 | 说明 |
| --- | --- |
| `PORT` | HTTP 端口，默认 `3000` |
| `JWT_SECRET` | JWT 签名密钥，至少 16 个字符 |
| `CORS_ORIGIN` | 允许跨域的前端源 |
| `DATABASE_URL` | 本机 Node 连接 PostgreSQL 的地址，开发时用 `localhost` |
| `REDIS_URL` | 本机 Node 连接 Redis 的地址，开发时用 `localhost` |
| `LOG_LEVEL` | 日志级别，默认 `info` |
| `POSTGRES_PASSWORD` | 给 Docker Compose 用，写在服务器 `.env` 里；本机 `npm run dev` 不读它 |

`.env.example` 里的 `localhost` 只给宿主机上的 Node 用。Docker 容器里的 API 会改连 Compose 服务名 `db` 和 `redis`。

## 本地开发

先启动 PostgreSQL 和 Redis，并创建数据库 `blog`。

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

正式环境在服务器项目目录手动创建一份 `.env`，至少包含：

```env
JWT_SECRET=换成至少16位的强密钥
CORS_ORIGIN=https://你的前端域名
POSTGRES_PASSWORD=换成更强的数据库密码
```

服务器上的 `.env` 不要写 `DATABASE_URL=...localhost...`。Compose 会让 API 容器连接 `db` 和 `redis`。这份文件已被 Git 忽略，不要提交。

## GitHub Actions 发布

普通推 `main` 不会自动部署。先 `git push`，再：

```bash
yarn release
```

`yarn release` 会提交并推送 `.release`，GitHub Actions 发现这个文件变化后，先跑测试，再 SSH 到腾讯云服务器执行：

```bash
git fetch origin main
git reset --hard origin/main
docker compose up --build -d
```

仓库 Settings → Secrets and variables → Actions 里需要配置：

| Secret | 说明 |
| --- | --- |
| `SSH_HOST` | 服务器公网 IP |
| `SSH_USER` | 登录用户，当前机器是 `root` |
| `SSH_PRIVATE_KEY` | 专门给 GitHub Actions 用的 SSH 私钥 |

服务器上还要先准备好 Docker，以及 `/root/node-learn/.env`。第一次也可以手动 clone 项目并启动，之后交给 Actions 更新。

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/health` | 健康检查 |
| `POST` | `/auth/register` | 注册，返回用户信息和 JWT |
| `POST` | `/auth/login` | 登录，返回用户信息和 JWT |
| `GET` | `/posts` | 已发布文章列表 |
| `GET` | `/posts/:slug` | 已发布文章详情 |
| `POST` | `/posts` | 创建文章，需登录 |
| `PATCH` | `/posts/:id` | 更新文章，作者或管理员 |
| `DELETE` | `/posts/:id` | 删除文章，作者或管理员 |
| `POST` | `/uploads` | 上传文件，字段名 `file`，需登录 |
| `GET` | `/uploads/:filename` | 访问已上传文件 |

需要登录的接口在请求头带上：

```http
Authorization: Bearer <token>
```
