import type { IncomingMessage, ServerResponse } from "node:http";
import {
  HttpError,
  readJson,
  requestId,
  sendError,
  sendJson,
} from "./lib/http.js";
import * as store from "./notes/store.js";

export async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const rid = requestId(req);
  res.setHeader("x-request-id", rid);

  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    const { pathname } = url;
    const method = req.method ?? "GET";

    if (method === "GET" && pathname === "/health") {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === "GET" && pathname === "/notes") {
      sendJson(res, 200, { items: store.listNotes() });
      return;
    }

    const noteMatch = pathname.match(/^\/notes\/([^/]+)$/);
    if (noteMatch) {
      const id = decodeURIComponent(noteMatch[1]!);
      if (method === "GET") {
        sendJson(res, 200, store.getNote(id));
        return;
      }
      if (method === "DELETE") { 
        store.deleteNote(id);
        res.writeHead(204);
        res.end();
        return;
      }
    }

    if (method === "POST" && pathname === "/notes") {
      // req（IncomingMessage）是一个 Readable 流，它实现了异步可迭代协议
      const body = await readJson<{ title: string; body?: string }>(req);
      const note = store.createNote(body);
      sendJson(res, 201, note);
      return;
    }

    throw new HttpError(404, "NOT_FOUND", "route not found");
  } catch (err) {
    sendError(res, err, rid);
  }
}
