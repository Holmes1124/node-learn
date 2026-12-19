import { Router } from "express";
import { z } from "zod";
import * as posts from "../services/posts.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../lib/errors.js";

/** 文章路由：挂到 /posts 下 */
export const postsRouter = Router();

const slugSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9-]+$/);

const createSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  published: z.boolean().optional(),
  slug: slugSchema,
});

/** 部分更新：至少提供一个字段 */
const patchSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    content: z.string().min(1).optional(),
    published: z.boolean().optional(),
    slug: slugSchema.optional(),
  })
  .refine(
    (b) =>
      b.title !== undefined ||
      b.content !== undefined ||
      b.published !== undefined ||
      b.slug !== undefined,
    { message: "empty patch" },
  );

/** GET /posts：已发布文章列表 */
postsRouter.get("/", async (_req, res, next) => {
  try {
    const items = await posts.listPublished();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

/** GET /posts/:slug：单篇已发布文章详情（Redis 缓存） */
postsRouter.get("/:slug", async (req, res, next) => {
  try {
    const slug = req.params.slug;
    if (typeof slug !== "string" || !slug) {
      throw new HttpError(400, "VALIDATION", "invalid slug");
    }
    const post = await posts.getPublishedBySlug(slug);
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

/** PATCH /posts/:id：作者或管理员可更新，并清除详情缓存 */
postsRouter.patch("/:id", requireAuth, async (req, res, next) => {
  try {
    const { userId, userRole } = req as AuthedRequest;
    const id = req.params.id;
    if (typeof id !== "string" || !id) {
      throw new HttpError(400, "VALIDATION", "invalid id");
    }
    const data = patchSchema.parse(req.body);
    const post = await posts.updateOwned(id, userId, userRole, {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.content !== undefined ? { content: data.content } : {}),
      ...(data.slug !== undefined ? { slug: data.slug } : {}),
      ...(data.published !== undefined ? { published: data.published } : {}),
    });
    res.json(post);
  } catch (e) {
    next(e);
  }
});

/** DELETE /posts/:id：作者或管理员可删除（需鉴权） */
postsRouter.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const { userId, userRole } = req as AuthedRequest;
    const id = req.params.id;
    if (typeof id !== "string" || !id) {
      throw new HttpError(400, "VALIDATION", "invalid id");
    }
    await posts.removeOwned(id, userId, userRole);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});
