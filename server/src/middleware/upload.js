import multer from "multer";
import { AppError, ErrorCodes } from "../utils/errors.js";

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

const storage = multer.memoryStorage();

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
