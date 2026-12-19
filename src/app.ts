import express from "express";
import cors from "cors";
import { env } from "./config.js";
import { uploadDir } from "./lib/upload.js";
import { authRouter } from "./routes/auth.js";
import { postsRouter } from "./routes/posts.js";
import { uploadsRouter } from "./routes/uploads.js";
import { errorHandler } from "./middleware/error.js";

export function createApp() {
  const app = express();
  // 跨域处理
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: false,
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
