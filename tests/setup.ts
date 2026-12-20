import { existsSync } from "node:fs";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

if (process.env.NODE_ENV === "test") {
  process.env.LOG_LEVEL = "silent";
}
