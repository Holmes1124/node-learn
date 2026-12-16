import { randomUUID } from "node:crypto";
import { HttpError } from "../lib/errors.js";

export type Task = {
  id: string;
  userId: string;
  title: string;
  done: boolean;
  createdAt: string;
};

const tasks = new Map<string, Task>();

export function listByUser(userId: string): Task[] {
  return [...tasks.values()]
    .filter((t) => t.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function create(userId: string, title: string, done = false): Task {
  const t: Task = {
    id: randomUUID(),
    userId,
    title: title.trim(),
    done,
    createdAt: new Date().toISOString(),
  };
  if (!t.title) throw new HttpError(400, "VALIDATION", "title required");
  tasks.set(t.id, t);
  return t;
}

export function getOwned(id: string, userId: string): Task {
  const t = tasks.get(id);
  if (!t || t.userId !== userId) {
    // 不暴露「存在但别人的」
    throw new HttpError(404, "NOT_FOUND", "task not found");
  }
  return t;
}

export function update(
  id: string,
  userId: string,
  patch: { title?: string; done?: boolean },
): Task {
  const t = getOwned(id, userId);
  if (patch.title !== undefined) {
    const title = patch.title.trim();
    if (!title) throw new HttpError(400, "VALIDATION", "title required");
    t.title = title;
  }
  if (patch.done !== undefined) t.done = patch.done;
  return t;
}

export function remove(id: string, userId: string): void {
  getOwned(id, userId);
  tasks.delete(id);
}
