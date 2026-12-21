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

  process.on("SIGTERM", () => {
    server.close(() => mongoose.connection.close());
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
