import http from "node:http";
import { handler } from "./app.js";

// 优先读环境变量 PORT，未设置时默认 3000
const port = Number(process.env.PORT ?? 3000);

// 创建 HTTP 服务器，把每个请求交给 app 层的 handler 处理
const server = http.createServer((req, res) => {
  // void：明确忽略 Promise，避免未处理的 floating promise
  void handler(req, res);
});

server.listen(port, () => {
  console.info(`listening on http://localhost:${port}`);
});

/** 优雅关闭：先停接新连接，超时后强制退出 */
function shutdown(signal: string) {
  console.info("shutdown", signal);
  // 关闭监听；现有连接结束后再 exit(0)
  // process.exit(0)：正常退出。连接都关干净了
  server.close(() => process.exit(0));
  // 10s 内关不完就强制退出；unref 避免定时器拖住进程
  // process.exit(1)：异常/强制退出
  setTimeout(() => process.exit(1), 10_000).unref();
}

// Docker / 进程管理器发 SIGTERM；Ctrl+C 发 SIGINT
// SIGTERM（signal terminate）是操作系统发给进程的
process.on("SIGTERM", () => shutdown("SIGTERM"));
// SIGINT（signal interrupt）是「中断」信号，终端里按 Ctrl+C 时发给前台进程
process.on("SIGINT", () => shutdown("SIGINT"));
