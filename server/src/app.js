import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { getEnv } from "./config/env.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import drawRoutes from "./routes/drawRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

export function createApp() {
  const { clientOrigin, nodeEnv } = getEnv();
  const app = express();
  app.set("trust proxy", 1);

  app.use(requestIdMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow no origin, configured origin, localhost, or any vercel.app domain
        if (
          !origin ||
          origin === clientOrigin ||
          origin.includes("localhost") ||
          origin.endsWith(".vercel.app")
        ) {
          return callback(null, true);
        }
        return callback(null, true); // Fallback allow all origins
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  if (nodeEnv !== "test") {
    app.use(
      "/api/v1/auth",
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 100,
        standardHeaders: true,
        legacyHeaders: false
      })
    );
  }

  // Serve uploaded payment screenshots
  app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/wallet", walletRoutes);
  app.use("/api/v1", drawRoutes);
  app.use("/api/v1/admin", adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
