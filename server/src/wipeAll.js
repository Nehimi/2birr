import mongoose from "mongoose";
import { getEnv } from "./config/env.js";

async function wipeEverything() {
  const { mongodbUri } = getEnv();
  await mongoose.connect(mongodbUri);

  console.log("Wiping ALL data from MongoDB...");

  const collections = await mongoose.connection.db.collections();
  for (const collection of collections) {
    await collection.deleteMany({});
    console.log(`Cleared collection: ${collection.collectionName}`);
  }

  console.log("✅ MongoDB database is now 100% clean and empty from scratch!");
  await mongoose.disconnect();
}

wipeEverything().catch((err) => {
  console.error("Wipe error:", err);
  process.exit(1);
});
