import { existsSync } from "node:fs";

if (existsSync(".env.example")) {
  process.loadEnvFile(".env.example");
}

if (process.env.NODE_ENV === "test") {
  process.env.LOG_LEVEL = "silent";
}
