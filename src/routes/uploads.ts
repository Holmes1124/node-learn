import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../lib/errors.js";
import { parseUpload } from "../lib/upload.js";

/** 上传路由：挂到 /uploads 下 */
export const uploadsRouter = Router();

/** POST /uploads：登录后上传单个文件，字段名 file */
uploadsRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    await parseUpload(req, res);
    if (!req.file) {
      throw new HttpError(400, "VALIDATION", "file required");
    }
    const { userId } = req as AuthedRequest;
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: userId,
    });
  } catch (e) {
    next(e);
  }
});
