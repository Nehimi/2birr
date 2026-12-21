import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { AppError, ErrorCodes } from "../utils/errors.js";

const uploadsDir = path.resolve(process.cwd(), "uploads", "deposits");
fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXT_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(uploadsDir, { recursive: true });
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = EXT_BY_MIME[file.mimetype] || ".png";
    cb(null, `dep_${Date.now()}_${crypto.randomBytes(6).toString("hex")}${ext}`);
  }
});

export const uploadDepositScreenshot = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(
        new AppError(
          400,
          ErrorCodes.VALIDATION_ERROR,
          "Only JPG, PNG, or WebP screenshot images are allowed."
        )
      );
    }
    return cb(null, true);
  }
});
