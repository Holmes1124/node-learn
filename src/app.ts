import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { env } from "./config.js";
import { logger } from "./lib/logger.js";
import { uploadDir } from "./lib/upload.js";
import { authRouter } from "./routes/auth.js";
import { postsRouter } from "./routes/posts.js";
import { uploadsRouter } from "./routes/uploads.js";
import { errorHandler } from "./middleware/error.js";

export function createApp() {
  const app = express();

  // CORS 放最前：预检和后续 429/4xx 响应都能带上跨域头
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: false,
    }),
  );
  // 安全响应头，降低 XSS、点击劫持、MIME 嗅探等常见风险
  app.use(
    helmet({
      contentSecurityPolicy: false, // 禁用 CSP
      crossOriginEmbedderPolicy: false, // 避免和某些前端资源策略冲突
    }),
  );
  // 访问日志：记录 method / url / status / 耗时；/health 不刷屏
  app.use(
    pinoHttp({
      // 使用全局 logger
      logger,
      // 忽略 /health 请求，不刷屏
      autoLogging: {
        ignore: (req) => req.url === "/health",
      },
    }),
  );
  // 登录限流：放在 json 解析前，超限请求不必读 body
  app.use(
    "/auth/login",
    rateLimit({
      windowMs: 60_000,
      max: 20,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  // Express 内置的请求体解析中间件：
  // 把 Content-Type: application/json 的请求体解析成对象，挂到 req.body 上
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/auth", authRouter);
  app.use("/posts", postsRouter);
  app.use("/uploads", uploadsRouter);
  // 已上传文件的静态访问：GET /uploads/<filename>
  app.use("/uploads", express.static(uploadDir));

  app.use(errorHandler);
  return app;
}
