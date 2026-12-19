import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config.js";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";

export type UserRole = "USER" | "ADMIN";

/** 已鉴权请求：在普通 Request 上挂了当前用户 id 和角色 */
export type AuthedRequest = Request & { userId: string; userRole: UserRole };

/** JWT payload：用标准 claim `sub` 存用户 id */
type JwtPayload = { sub: string };

/** 签发登录 token，有效期 7 天 */
export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: "7d" });
}

/**
 * 鉴权中间件：校验 Authorization: Bearer <token>，
 * 通过后把 userId / userRole 写入 req，失败则 next(HttpError) 交给错误中间件。
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const header = req.headers.authorization;
    // 必须是 Bearer 方案
    if (!header?.startsWith("Bearer ")) {
      throw new HttpError(401, "UNAUTHORIZED", "missing bearer token");
    }
    const token = header.slice("Bearer ".length);
    // 验签并解析 payload；签名不对或过期会抛错
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!payload.sub) throw new HttpError(401, "UNAUTHORIZED", "invalid token");

    // 角色以数据库为准，改角色后不必等旧 token 过期
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true },
    });
    if (!user) throw new HttpError(401, "UNAUTHORIZED", "invalid token");

    const authed = req as AuthedRequest;
    authed.userId = user.id;
    authed.userRole = user.role === "ADMIN" ? "ADMIN" : "USER";
    next();
  } catch (e) {
    // 统一转成 HttpError，走全局 errorHandler
    if (e instanceof HttpError) next(e);
    else next(new HttpError(401, "UNAUTHORIZED", "invalid token"));
  }
}
