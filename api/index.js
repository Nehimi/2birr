import { connectDB } from "../server/src/db.js";
import { createApp } from "../server/src/app.js";

const app = createApp();

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error("Vercel DB connection error:", err);
  }
  return app(req, res);
}
