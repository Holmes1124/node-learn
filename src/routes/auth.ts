import { Router } from "express";
import { z } from "zod";
import * as users from "../store/users.js";
import { signToken } from "../middleware/auth.js";

/** 认证路由：挂到 /auth 下，提供注册与登录 */
export const authRouter = Router();

/** 注册/登录共用的请求体校验 */
const credSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

/** POST /auth/register：建用户并返回 JWT */
authRouter.post("/register", async (req, res, next) => {
  try {
    const { email, password } = credSchema.parse(req.body);
    const user = await users.register(email, password);
    const token = signToken(user.id);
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
