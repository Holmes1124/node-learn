import { Router, type Request } from "express";
import { z } from "zod";
import * as store from "../store/tasks.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";

/** 任务路由：挂到 /tasks 下；整棵子树都要先鉴权 */
export const tasksRouter = Router();

const createSchema = z.object({
  title: z.string().min(1).max(200),
  done: z.boolean().optional(),
});

/** 部分更新：title / done 至少提供一个 */
const patchSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    done: z.boolean().optional(),
  })
  .refine((b) => b.title !== undefined || b.done !== undefined, {
    message: "empty patch",
  });

/** requireAuth 已写入 userId；经 unknown 断言，兼容带 params 的 Request 泛型 */
function userIdOf(req: Request): string {
  return (req as unknown as AuthedRequest).userId;
}

tasksRouter.use(requireAuth);

/** GET /tasks：当前用户的任务列表 */
tasksRouter.get("/", (req, res, next) => {
  try {
    res.json({ items: store.listByUser(userIdOf(req)) });
  } catch (e) {
    next(e);
  }
});

/** POST /tasks：创建任务 */
tasksRouter.post("/", (req, res, next) => {
  try {
    const body = createSchema.parse(req.body);
    const task = store.create(userIdOf(req), body.title, body.done ?? false);
    res.status(201).json(task);
  } catch (e) {
    next(e);
  }
});

/** PATCH /tasks/:id：更新自己的任务 */
tasksRouter.patch("/:id", (req, res, next) => {
  try {
    const body = patchSchema.parse(req.body);
    // exactOptionalPropertyTypes：只传入实际有值的字段，避免显式 undefined
    const patch: { title?: string; done?: boolean } = {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.done !== undefined ? { done: body.done } : {}),
    };
    res.json(store.update(req.params.id, userIdOf(req), patch));
  } catch (e) {
    next(e);
  }
});

/** DELETE /tasks/:id：删除自己的任务 */
tasksRouter.delete("/:id", (req, res, next) => {
  try {
    store.remove(req.params.id, userIdOf(req));
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});
