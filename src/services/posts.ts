import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";
import type { UserRole } from "../middleware/auth.js";
import { cacheDel, cacheGet, cacheSet } from "../redis.js";

export type CreatePostInput = {
  title: string;
  content: string;
  slug: string;
  published?: boolean;
};

export type UpdatePostInput = {
  title?: string;
  content?: string;
  slug?: string;
  published?: boolean;
};

function postCacheKey(slug: string) {
  return `post:slug:${slug}`;
}

/** 作者本人或管理员可改/删文章 */
function assertCanMutate(authorId: string, userId: string, userRole: UserRole) {
  if (authorId !== userId && userRole !== "ADMIN") {
    throw new HttpError(403, "FORBIDDEN", "forbidden");
  }
}

// 清除指定 slug 的redis缓存
async function invalidatePostCache(...slugs: string[]) {
  const keys = [...new Set(slugs.filter(Boolean))].map(postCacheKey);
  if (keys.length) await cacheDel(...keys);
}

/** 查询已发布文章列表，按创建时间倒序 */
export function listPublished() {
  return prisma.post.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    // 只返回必要的字段，避免数据泄露
    select: {
      id: true,
      title: true,
      slug: true,
      createdAt: true,
      author: { select: { id: true, name: true } },
    },
  });
}

/** 按 slug 获取已发布文章详情；优先读 Redis，未命中再查库并回填 */
export async function getPublishedBySlug(slug: string) {
  const cached = await cacheGet<
    Awaited<ReturnType<typeof loadPublishedBySlug>>
  >(postCacheKey(slug));
  if (cached) return cached;
  const post = await loadPublishedBySlug(slug);
  await cacheSet(postCacheKey(slug), post);
  return post;
}

async function loadPublishedBySlug(slug: string) {
  const post = await prisma.post.findUnique({
    where: { slug },
    // 关联作者信息
    include: { author: { select: { id: true, name: true, email: true } } },
  });
  if (!post || !post.published) {
    throw new HttpError(404, "NOT_FOUND", "post not found");
  }
  return post;
}

/** 为指定作者创建文章；已发布则清掉同 slug 的旧缓存 */
export async function create(authorId: string, data: CreatePostInput) {
  const post = await prisma.post.create({
    data: {
      title: data.title,
      content: data.content,
      slug: data.slug,
      authorId,
      ...(data.published !== undefined ? { published: data.published } : {}),
    },
  });
  if (post.published) await invalidatePostCache(post.slug);
  return post;
}

/** 更新文章：作者或管理员可操作，并删除相关详情缓存 */
export async function updateOwned(
  id: string,
  userId: string,
  userRole: UserRole,
  data: UpdatePostInput,
) {
  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "NOT_FOUND", "post not found");
  assertCanMutate(existing.authorId, userId, userRole);

  const post = await prisma.post.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.content !== undefined ? { content: data.content } : {}),
      ...(data.slug !== undefined ? { slug: data.slug } : {}),
      ...(data.published !== undefined ? { published: data.published } : {}),
    },
    include: { author: { select: { id: true, name: true, email: true } } },
  });

  await invalidatePostCache(existing.slug, post.slug);
  return post;
}

/** 删除文章：作者或管理员可操作，不存在抛 404 */
export async function removeOwned(
  id: string,
  userId: string,
  userRole: UserRole,
): Promise<void> {
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) throw new HttpError(404, "NOT_FOUND", "post not found");
  assertCanMutate(post.authorId, userId, userRole);
  await prisma.post.delete({ where: { id: post.id } });
  await invalidatePostCache(post.slug);
}
