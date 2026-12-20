import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { HttpError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";

// 错误处理中间件，express靠参数个数来区分中间件（4个参数是错误中间件）
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  // Zod 错误处理
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION",
        message: "invalid body",
        details: err.flatten(),
      },
    });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }
  if (err instanceof MulterError) {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    res.status(400).json({
      error: {
        code: "VALIDATION",
        message: tooLarge ? "file too large" : err.message,
      },
    });
    return;
  }
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002"
  ) {
    res.status(409).json({
      error: { code: "CONFLICT", message: "resource already exists" },
    });
    return;
  }
  (req.log ?? logger).error({ err }, "unhandled error");
  res.status(500).json({
    error: { code: "INTERNAL", message: "internal error" },
  });
};
