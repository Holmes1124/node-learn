import { Router } from "express";
import { z } from "zod";
import * as users from "../services/users.js";
import { signToken } from "../middleware/auth.js";

/** 认证路由：挂到 /auth 下，提供注册与登录 */
export const authRouter = Router();

/** 登录请求体校验 */
const credSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

/** 注册请求体校验（支持可选昵称） */
const registerSchema = credSchema.extend({
  name: z.string().trim().min(1).max(100).optional(),
});

/** POST /auth/register：建用户并返回 JWT */
authRouter.post("/register", async (req, res, next) => {
  try {
    const { email, password, name } = registerSchema.parse(req.body);
    const user = await users.register(email, password, name);
    const token = signToken(user.id);
    // 201 Created 表示资源创建成功
    res.status(201).json({ user: users.publicUser(user), token });
  } catch (e) {
    // Zod / HttpError 等交给全局 errorHandler
    next(e);
  }
});

/** POST /auth/login：校验凭证成功后签发 JWT */
authRouter.post("/login", async (req, res, next) => {
  try {
    const { email, password } = credSchema.parse(req.body);
    const user = await users.verifyLogin(email, password);
    res.json({ user: users.publicUser(user), token: signToken(user.id) });
  } catch (e) {
    next(e);
  }
});
