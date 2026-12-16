import type { IncomingMessage, ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";

/** 可预期的 HTTP 业务错误，带 status / code，由 sendError 统一转成 JSON 响应 */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** 取请求追踪 ID：优先用客户端传来的 x-request-id，没有就生成 UUID */
export function requestId(req: IncomingMessage): string {
  const fromHeader = req.headers["x-request-id"];
  return typeof fromHeader === "string" && fromHeader
    ? fromHeader
    : randomUUID();
}

/** 写 JSON 响应：设置 content-type，可选附加其它响应头 */
export function sendJson(
  res: ServerResponse,
  status: number,
  data: unknown,
  headers?: Record<string, string>,
): void {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    ...headers,
  });
  res.end(body);
}

/**
 * 统一错误响应：
 * - HttpError → 按业务 status/code 返回
 * - 其它异常 → 打日志，对外只回 500，避免泄露内部细节
 */
export function sendError(
  res: ServerResponse,
  err: unknown,
  rid: string,
): void {
  if (err instanceof HttpError) {
    sendJson(res, err.status, {
      error: { code: err.code, message: err.message },
      requestId: rid,
    });
    return;
  }
  console.error({ requestId: rid, err });
  sendJson(res, 500, {
    error: { code: "INTERNAL", message: "internal error" },
    requestId: rid,
  });
}

/** 读完请求体并解析为 JSON；空 body / 非法 JSON 抛 HttpError(400) */
export async function readJson<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  // IncomingMessage 可 async 迭代，按块读入再拼接
  // 遍历异步可迭代对象
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) throw new HttpError(400, "EMPTY_BODY", "body required");
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new HttpError(400, "INVALID_JSON", "invalid json");
  }
}
