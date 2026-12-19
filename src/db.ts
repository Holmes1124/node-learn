import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { env } from "./config.js";

/** 借 globalThis 缓存 PrismaClient，避免开发热重载时反复新建连接池 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** 全局复用的 Prisma 客户端单例 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
    // 开发环境打印 SQL/警告，生产只打错误
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "warn", "error"]
        : ["error"],
  });

// 非生产环境挂到全局，供下次模块重载复用
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
