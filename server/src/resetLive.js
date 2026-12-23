import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { getEnv } from "./config/env.js";
import { User } from "./models/User.js";
import { Draw } from "./models/Draw.js";
import { Ticket } from "./models/Ticket.js";
import { Deposit } from "./models/Deposit.js";
import { Withdrawal } from "./models/Withdrawal.js";

async function resetAndCreateLiveDraw() {
  const { mongodbUri } = getEnv();
  await mongoose.connect(mongodbUri);

  console.log("Cleaning MongoDB mockup data...");

  // Clear mock tickets, draws, deposits, withdrawals
  await Ticket.deleteMany({});
  await Draw.deleteMany({});
  await Deposit.deleteMany({});
  await Withdrawal.deleteMany({});

  // Keep Admin, remove mock test users
  await User.deleteMany({ role: { $ne: "admin" } });
  console.log("Cleared mock tickets, draws, deposits, withdrawals, and mock users.");

  // Ensure Admin account exists
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin2Birr!2026";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  let admin = await User.findOne({ role: "admin" });
  if (!admin) {
    admin = await User.create({
      fullName: "2Birr Admin",
      phone: "0904864188",
      passwordHash,
      role: "admin",
      walletBalance: 10000
    });
    console.log("Created admin account with phone 0904864188");
  }

  // Create First Official Live 2 ETB Draw!
  const now = new Date();
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const officialLiveDraw = await Draw.create({
    title: "☕🎰 ለቡና የ 2 ብር ዕለታዊ ዕጣ #1",
    description: "በ 2 ብር ብቻ ተጫውተው 200 ብር ያሸንፉ!",
    ticketPrice: 2,
    prizeAmount: 200,
    minNumber: 1,
    maxNumber: 100,
    maxTickets: 100,
    ticketsSold: 0,
    status: "OPEN",
    opensAt: now,
    closesAt: next7Days,
    createdBy: admin._id
  });

  console.log(`🎉 First Official Live Draw Created: ${officialLiveDraw.title}`);
  await mongoose.disconnect();
}

resetAndCreateLiveDraw().catch((err) => {
  console.error("Reset error:", err);
  process.exit(1);
});
