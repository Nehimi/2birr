import mongoose from "mongoose";
import { getEnv } from "./config/env.js";
import { createApp } from "./app.js";

async function start() {
  const { port, mongodbUri } = getEnv();
  await mongoose.connect(mongodbUri);
  console.log("Connected to MongoDB");

  const app = createApp();
  const server = app.listen(port, () => {
    console.log(`2Birr API server listening on http://localhost:${port}`);
  });

  // Auto-start Telegram Bot inside the backend server process if token exists
  const tgToken = process.env.TELEGRAM_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
  if (tgToken) {
    try {
      await import("../../telegram-bot/bot.js");
      console.log("Telegram Bot started automatically inside backend server.");
    } catch (err) {
      console.error("Failed to start Telegram Bot inside server:", err.message);
    }
  }

  process.on("SIGTERM", () => {
    server.close(() => mongoose.connection.close());
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
