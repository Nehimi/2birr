import mongoose from "mongoose";
import { getEnv } from "./config/env.js";

let isConnected = false;

export async function connectDB() {
  if (isConnected || mongoose.connection.readyState >= 1) {
    return;
  }
  const { mongodbUri } = getEnv();
  await mongoose.connect(mongodbUri);
  isConnected = true;
}
