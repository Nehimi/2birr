import { AppError, ErrorCodes } from "../utils/errors.js";

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: ErrorCodes.RESOURCE_NOT_FOUND,
      message: `Route ${req.method} ${req.originalUrl} not found.`
    },
    requestId: req.requestId
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.fields ? { fields: err.fields } : {})
      },
      requestId: req.requestId
    });
  }

  // Multer errors
  if (err && err.name === "MulterError") {
    return res.status(400).json({
      error: {
        code: ErrorCodes.VALIDATION_ERROR,
        message: err.code === "LIMIT_FILE_SIZE" ? "Screenshot must be 5MB or smaller." : err.message
      },
      requestId: req.requestId
    });
  }

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    return res.status(409).json({
      error: {
        code: "CONFLICT",
        message: "A record with this unique value already exists."
      },
      requestId: req.requestId
    });
  }

  console.error(`[${req.requestId}] Unexpected error:`, err);
  return res.status(500).json({
    error: {
      code: ErrorCodes.INTERNAL_ERROR,
      message: "An unexpected server error occurred."
    },
    requestId: req.requestId
  });
}
