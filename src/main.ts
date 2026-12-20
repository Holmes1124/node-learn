import { createApp } from "./app.js";
import { env } from "./config.js";
import { prisma } from "./db.js";
import { logger } from "./lib/logger.js";
import { redis } from "./redis.js";

const app = createApp();
const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, `http://localhost:${env.PORT}`);
});

let shuttingDown = false;

function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "shutdown");
  server.close(async () => {
    try {
      // 断开数据库和 Redis；quit 会等未完成命令后再关连接
      await prisma.$disconnect();
      await redis.quit();
      process.exit(0);
    } catch (e) {
      logger.error({ err: e }, "shutdown failed");
      process.exit(1);
    }
  });
  // 如果10秒后还没有关闭，则强制退出
  setTimeout(() => process.exit(1), 10_000).unref();
}
// 系统终止信号处理
process.on("SIGTERM", () => shutdown("SIGTERM"));
// 系统中断信号处理，通常是Ctrl+C
process.on("SIGINT", () => shutdown("SIGINT"));
