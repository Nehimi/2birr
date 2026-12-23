import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { getEnv } from "./config/env.js";
import { User } from "./models/User.js";

async function createAdmin() {
  const { mongodbUri } = getEnv();
  await mongoose.connect(mongodbUri);

  const phone = "0964174098";
  const password = "Admin2Birr!2026";

  const existing = await User.findOne({ phone });
  if (existing) {
    existing.role = "admin";
    await existing.save();
    console.log(`✅ User with phone ${phone} promoted to ADMIN.`);
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await User.create({
      fullName: "2Birr Admin",
      phone,
      passwordHash,
      role: "admin",
      walletBalance: 10000
    });
    console.log(`✅ Created new ADMIN account with phone ${phone} and password: ${password}`);
  }

  await mongoose.disconnect();
}

createAdmin().catch((err) => {
  console.error("Create admin error:", err);
  process.exit(1);
});
