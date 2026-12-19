import { createApp } from "./app.js";
import { env } from "./config.js";
import { prisma } from "./db.js";

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.info(`http://localhost:${env.PORT}`);
});

function shutdown(signal: string) {
  console.info("shutdown", signal);
  server.close(async () => {
    // 断开数据库连接
    await prisma.$disconnect();
    // 正常退出
    process.exit(0);
  });
  // 如果10秒后还没有关闭，则强制退出
  setTimeout(() => process.exit(1), 10_000).unref();
}
// 系统终止信号处理
process.on("SIGTERM", () => shutdown("SIGTERM"));
// 系统中断信号处理，通常是Ctrl+C
process.on("SIGINT", () => shutdown("SIGINT"));
