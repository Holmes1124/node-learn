import { Router } from "express";
import { z } from "zod";
import * as posts from "../services/posts.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../lib/errors.js";

/** 文章路由：挂到 /posts 下 */
export const postsRouter = Router();

const createSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  published: z.boolean().optional(),
  slug: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9-]+$/),
});

/** GET /posts：已发布文章列表 */
postsRouter.get("/", async (_req, res, next) => {
  try {
    const items = await posts.listPublished();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

/** GET /posts/:slug：单篇已发布文章详情 */
postsRouter.get("/:slug", async (req, res, next) => {
  try {
    const post = await posts.getPublishedBySlug(req.params.slug);
    res.json(post);
  } catch (e) {
    next(e);
  }
});

/** POST /posts：创建文章（需鉴权requireAuth中间件） */
postsRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    const userId = (req as AuthedRequest).userId;
    const data = createSchema.parse(req.body);
    const post = await posts.create(userId, {
      title: data.title,
      content: data.content,
      slug: data.slug,
      ...(data.published !== undefined ? { published: data.published } : {}),
    });
    res.status(201).json(post);
  } catch (e) {
    next(e);
  }
});

/** DELETE /posts/:id：删除自己的文章（需鉴权requireAuth） */
postsRouter.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const userId = (req as AuthedRequest).userId;
    const id = req.params.id;
    if (typeof id !== "string" || !id) {
      throw new HttpError(400, "VALIDATION", "invalid id");
    }
    await posts.removeOwned(id, userId);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});
