import { createApp } from "./app.js";
import { env } from "./config.js";

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.info(`http://localhost:${env.PORT}`);
});

function shutdown(signal: string) {
  console.info("shutdown", signal);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
