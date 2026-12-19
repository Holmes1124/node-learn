import { prisma } from "../db.js";
import { HttpError } from "../lib/errors.js";

export type CreatePostInput = {
  title: string;
  content: string;
  slug: string;
  published?: boolean;
};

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

/** 按 slug 获取已发布文章详情，不存在或未发布时抛 404 */
export async function getPublishedBySlug(slug: string) {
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

/** 为指定作者创建文章 */
export function create(authorId: string, data: CreatePostInput) {
  return prisma.post.create({
    data: {
      title: data.title,
      content: data.content,
      slug: data.slug,
      authorId,
      ...(data.published !== undefined ? { published: data.published } : {}),
    },
  });
}

/** 删除作者自己的文章，不存在抛 404，非本人抛 403 */
export async function removeOwned(id: string, authorId: string): Promise<void> {
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) throw new HttpError(404, "NOT_FOUND", "post not found");
  if (post.authorId !== authorId) {
    throw new HttpError(403, "FORBIDDEN", "not your post");
  }
  await prisma.post.delete({ where: { id: post.id } });
}
