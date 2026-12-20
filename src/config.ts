import { z } from "zod";

/**
 * 环境变量校验与默认值。
 * 启动时用 Zod 解析 process.env，缺必填项或格式不对会直接抛错，避免带着错误配置跑起来。
 */
const envSchema = z.object({
  /** HTTP 监听端口，未设置时默认 3000 */
  PORT: z.coerce.number().default(3000),
  /** JWT 签名密钥，至少 16 个字符 */
  JWT_SECRET: z.string().min(16),
  /** 允许跨域的前端源，默认 Vite 开发地址 */
  CORS_ORIGIN: z.string(),
  /** PostgreSQL 连接串 */
  DATABASE_URL: z.string().min(1),
  /** Redis 连接串 */
  REDIS_URL: z.string().min(1),
  /** 日志级别；测试环境默认 silent，其它默认 info */
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default(process.env.NODE_ENV === "test" ? "silent" : "info"),
});

/** 解析后的环境配置，供 app / main 等模块直接使用 */
export const env = envSchema.parse({
  PORT: process.env.PORT,
  JWT_SECRET: process.env.JWT_SECRET,
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  DATABASE_URL: process.env.DATABASE_URL,
  REDIS_URL: process.env.REDIS_URL,
  LOG_LEVEL: process.env.LOG_LEVEL,
});
