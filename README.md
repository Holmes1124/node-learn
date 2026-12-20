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

复制并按本机情况修改 `.env`：

```env
CORS_ORIGIN=http://localhost:5173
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
| `DATABASE_URL` | PostgreSQL 连接串 |
| `REDIS_URL` | Redis 连接串 |
| `LOG_LEVEL` | 日志级别，默认 `info` |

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

正式环境请把 `docker-compose.yml` 里的 `JWT_SECRET` 换成更强的密钥。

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
