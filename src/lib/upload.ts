import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Request, Response } from "express";
import multer from "multer";
import { HttpError } from "./errors.js";

/** 上传目录：项目根下的 uploads/（dev / start 都从项目根启动） */
export const uploadDir = path.join(process.cwd(), "uploads");

const allowedExt = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".pdf",
  ".txt",
]);

const allowedMime = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "text/plain",
]);

/** 创建上传目录 */
fs.mkdirSync(uploadDir, { recursive: true });

/** 上传文件的存储配置 */
const storage = multer.diskStorage({
  // 存储目录
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  // 文件名
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});

/** 单文件上传的 multer 实例 */
// multer 只会解析 Content-Type: multipart/form-data
const uploadSingle = multer({
  // 存储配置
  storage,
  // 限制
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  // 文件过滤
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.has(ext) || !allowedMime.has(file.mimetype)) {
      cb(new HttpError(400, "VALIDATION", "unsupported file type"));
      return;
    }
    cb(null, true);
  },
}).single("file");

/** 单文件上传：字段名 file，最大 5MB；把 multer 回调包成 Promise */
export function parseUpload(req: Request, res: Response): Promise<void> {
  return new Promise((resolve, reject) => {
    uploadSingle(req, res, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}
