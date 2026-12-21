import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { getEnv } from "./config/env.js";
import { User, normalizeEmail } from "./models/User.js";
import { Draw } from "./models/Draw.js";

async function seed() {
  const { mongodbUri } = getEnv();
  await mongoose.connect(mongodbUri);

  const adminEmail = process.env.ADMIN_EMAIL || "admin@2birr.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin2Birr!2026";
  const emailNormalized = normalizeEmail(adminEmail);

  let admin = await User.findOne({ emailNormalized });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    admin = await User.create({
      fullName: "2Birr Admin",
      email: adminEmail,
      emailNormalized,
      passwordHash,
      role: "admin",
      walletBalance: 1000
    });
    console.log(`Created admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  const existingDraws = await Draw.countDocuments();
  if (existingDraws === 0) {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    await Draw.create([
      {
        title: "2Birr Daily Jackpot #1",
        description: "Pick a lucky number from 1 to 100 for just 2 ETB!",
        ticketPrice: 2,
        prizeAmount: 150,
        minNumber: 1,
        maxNumber: 100,
        maxTickets: 100,
        status: "OPEN",
        opensAt: now,
        closesAt: tomorrow,
        createdBy: admin._id
      },
      {
        title: "Weekend Mega 2Birr Draw",
        description: "Pick a number from 1 to 200 for 2 ETB and win 300 ETB!",
        ticketPrice: 2,
        prizeAmount: 300,
        minNumber: 1,
        maxNumber: 200,
        maxTickets: 200,
        status: "OPEN",
        opensAt: now,
        closesAt: nextWeek,
        createdBy: admin._id
      }
    ]);
    console.log("Seeded 2 sample OPEN draws.");
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
