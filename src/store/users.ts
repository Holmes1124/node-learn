import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { HttpError } from "../lib/errors.js";

/** 内存中的用户实体；密码只存哈希，不存明文 */
export type User = {
  id: string;
  email: string;
  passwordHash: string;
};

/** 主表：id -> User */
const users = new Map<string, User>();
/** 邮箱索引：规范化后的 email -> id，便于登录/查重 */
const byEmail = new Map<string, string>();

/**
 * 注册用户：邮箱转小写去空格，查重后 bcrypt 哈希密码并写入内存。
 * 冲突或密码过短时抛 HttpError。
 */
export async function register(email: string, password: string): Promise<User> {
  const normalized = email.trim().toLowerCase();
  if (byEmail.has(normalized)) {
    throw new HttpError(409, "EMAIL_TAKEN", "email already registered");
  }
  if (password.length < 8) {
    throw new HttpError(400, "VALIDATION", "password min 8 chars");
  }
  const user: User = {
    id: randomUUID(),
    email: normalized,
    // cost=10：演示够用，生产可按机器性能再调
    passwordHash: await bcrypt.hash(password, 10),
  };
  users.set(user.id, user);
  byEmail.set(normalized, user.id);
  return user;
}

/**
 * 登录校验：按邮箱找用户，再用 bcrypt.compare 比对密码。
 * 邮箱不存在或密码错误统一返回同一错误，避免泄露账号是否存在。
 */
export async function verifyLogin(
  email: string,
  password: string,
): Promise<User> {
  const id = byEmail.get(email.trim().toLowerCase());
  const user = id ? users.get(id) : undefined;
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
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
  return { id: u.id, email: u.email };
}
