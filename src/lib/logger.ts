import pino from "pino";
import { env } from "../config.js";

//是否使用 pretty 输出
const usePretty =
  process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test";

//全局 logger：开发环境 pretty 输出，生产 / 测试打 JSON 或静默
export const logger = pino({
  //日志级别
  level: env.LOG_LEVEL, //日志级别
  //隐藏敏感数据
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "password",
      "*.password",
      "token",
      "*.token",
    ],
    censor: "[Redacted]",
  },
  //是否使用 pretty 输出
  ...(usePretty
    ? {
        transport: {
          target: "pino-pretty", // 使用 pino-pretty 输出
          options: { colorize: true, translateTime: "SYS:standard" },
        },
      }
    : {}),
});
