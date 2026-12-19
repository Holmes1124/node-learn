import bcrypt from "bcryptjs";
import { Prisma, type User } from "@prisma/client";
import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";

export type { User };

/**
 * 注册用户：邮箱转小写去空格，bcrypt 哈希密码后写入数据库。
 * 邮箱冲突或密码过短时抛 HttpError。
 */
export async function register(
  email: string,
  password: string,
  name?: string,
): Promise<User> {
  const normalized = email.trim().toLowerCase();
  if (password.length < 8) {
    throw new HttpError(400, "VALIDATION", "password min 8 chars");
  }
  // cost=10：演示够用，生产可按机器性能再调
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    return await prisma.user.create({
      data: {
        email: normalized,
        passwordHash,
        ...(name !== undefined ? { name } : {}),
      },
    });
  } catch (e) {
    // 如果错误是数据库唯一约束冲突，则抛出409错误
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      throw new HttpError(409, "EMAIL_TAKEN", "email already registered");
    }
    throw e;
  }
}

/**
 * 登录校验：按邮箱查用户，再用 bcrypt.compare 比对密码。
 * 邮箱不存在或密码错误统一返回同一错误，避免泄露账号是否存在。
 */
export async function verifyLogin(
  email: string,
  password: string,
): Promise<User> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    // 401 Unauthorized 表示凭证错误
    throw new HttpError(
      401,
      "INVALID_CREDENTIALS",
      "invalid email or password",
    );
  }
  return user;
}

/** 对外返回的用户信息，去掉 passwordHash */
export function publicUser(u: User) {
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}
