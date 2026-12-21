import mongoose from "mongoose";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import authRoutes from "../server/src/routes/authRoutes.js";
import walletRoutes from "../server/src/routes/walletRoutes.js";
import drawRoutes from "../server/src/routes/drawRoutes.js";
import adminRoutes from "../server/src/routes/adminRoutes.js";
import { requestIdMiddleware } from "../server/src/middleware/requestId.js";
import { notFoundHandler, errorHandler } from "../server/src/middleware/errorHandler.js";

const app = express();

app.use(requestIdMiddleware);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);
app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(express.json({ limit: "5mb" }));
app.use(cookieParser());

// Database Connection Middleware for Vercel Serverless
let isConnected = false;
async function connectDB() {
  if (isConnected || mongoose.connection.readyState >= 1) return;
  const mongodbUri =
    process.env.MONGODB_URI ||
    "mongodb+srv://nehimiagulufa748_db_user:4m6bYFl758bLBeNc@cluster0.urcqvex.mongodb.net/twobirr?retryWrites=true&w=majority";
  await mongoose.connect(mongodbUri);
  isConnected = true;
}

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("Vercel DB Connection Error:", err);
    return res.status(500).json({ error: { message: "Database connection failed." } });
  }
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/wallet", walletRoutes);
app.use("/api/v1", drawRoutes);
app.use("/api/v1/admin", adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
