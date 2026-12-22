import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { getEnv } from "./config/env.js";
import { User } from "./models/User.js";
import { Draw } from "./models/Draw.js";
import { Ticket } from "./models/Ticket.js";

async function seed() {
  const { mongodbUri } = getEnv();
  await mongoose.connect(mongodbUri);

  console.log("Seeding realistic Ethiopian mock data for 2Birr.com...");

  // Drop old unique email index if exists
  try {
    await mongoose.connection.collection("users").dropIndex("emailNormalized_1");
  } catch {}

  await User.deleteMany({});
  await Draw.deleteMany({});
  await Ticket.deleteMany({});
  console.log("Cleared old database collections.");

  // 1. Create Admin
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin2Birr!2026";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await User.create({
    fullName: "2Birr Admin",
    phone: "0904864188",
    passwordHash,
    role: "admin",
    walletBalance: 10000
  });
  console.log("Created admin account with phone 0904864188");

  // 2. Create Sample Ethiopian Users
  const sampleUsers = [
    { fullName: "አበበ በቀለ", phone: "0911121314" },
    { fullName: "ጌታቸው ካሳ", phone: "0922232425" },
    { fullName: "እየሩሳሌም ተስፋዬ", phone: "0933343536" },
    { fullName: "ነሂሚያ ጉሉፋ", phone: "0904864189" }
  ];

  const createdUserDocs = [];
  for (const u of sampleUsers) {
    const userPassHash = await bcrypt.hash("User1234!", 10);
    const userDoc = await User.create({
      fullName: u.fullName,
      phone: u.phone,
      passwordHash: userPassHash,
      role: "user",
      walletBalance: 50
    });
    createdUserDocs.push(userDoc);
  }

  const abebe = createdUserDocs[0];
  const getachew = createdUserDocs[1];
  const yerusalem = createdUserDocs[2];
  const nehimi = createdUserDocs[3];

  const now = new Date();
  const past3Days = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const past2Days = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const past1Day = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
  const next3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  // 3. Create Published Winner Draws
  const publishedDrawsData = [
    {
      title: "☕ ለቡና ዕለታዊ የ 2 ብር ዕጣ #1",
      description: "በ 2 ብር ብቻ የተጫወቱት አሸናፊ ዕጣ!",
      ticketPrice: 2,
      prizeAmount: 150,
      minNumber: 1,
      maxNumber: 100,
      maxTickets: 100,
      ticketsSold: 100,
      winningNumber: 14,
      status: "PUBLISHED",
      opensAt: past3Days,
      closesAt: past2Days,
      createdBy: admin._id,
      winner: abebe
    },
    {
      title: "🎰 ለቡና ሳምንታዊ ታላቅ ዕጣ #2",
      description: "ሳምንታዊ የታላቅ ሽልማት ዕጣ!",
      ticketPrice: 2,
      prizeAmount: 300,
      minNumber: 1,
      maxNumber: 100,
      maxTickets: 100,
      ticketsSold: 100,
      winningNumber: 27,
      status: "PUBLISHED",
      opensAt: past2Days,
      closesAt: past1Day,
      createdBy: admin._id,
      winner: getachew
    },
    {
      title: "🌟 ለቡና የሳምንቱ መጨረሻ ልዩ ዕጣ #3",
      description: "ልዩ የሳምንቱ መጨረሻ 500 ብር ሽልማት!",
      ticketPrice: 2,
      prizeAmount: 500,
      minNumber: 1,
      maxNumber: 100,
      maxTickets: 100,
      ticketsSold: 100,
      winningNumber: 8,
      status: "PUBLISHED",
      opensAt: past1Day,
      closesAt: now,
      createdBy: admin._id,
      winner: yerusalem
    }
  ];

  for (const drawData of publishedDrawsData) {
    const winnerUser = drawData.winner;
    delete drawData.winner;
    const draw = await Draw.create(drawData);

    await Ticket.create({
      drawId: draw._id,
      userId: winnerUser._id,
      selectedNumber: draw.winningNumber,
      pricePaid: draw.ticketPrice,
      ticketCode: `2B-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      status: "WON",
      wonAmount: draw.prizeAmount
    });
  }

  // 4. Create OPEN Live Draws
  const openDrawsData = [
    {
      title: "🔥 ለቡና የ 2 ብር ዕለታዊ ዕጣ #4",
      description: "በ 2 ብር ብቻ ይጫወቱ፣ 200 ብር ያሸንፉ!",
      ticketPrice: 2,
      prizeAmount: 200,
      minNumber: 1,
      maxNumber: 100,
      maxTickets: 100,
      ticketsSold: 42,
      status: "OPEN",
      opensAt: now,
      closesAt: next3Days,
      createdBy: admin._id
    },
    {
      title: "🎰 ለቡና ታላቅ የሳምንቱ ዕጣ #5",
      description: "በ 2 ብር ብቻ ይጫወቱ፣ 500 ብር ያሸንፉ!",
      ticketPrice: 2,
      prizeAmount: 500,
      minNumber: 1,
      maxNumber: 100,
      maxTickets: 100,
      ticketsSold: 18,
      status: "OPEN",
      opensAt: now,
      closesAt: next7Days,
      createdBy: admin._id
    }
  ];

  for (const drawData of openDrawsData) {
    const draw = await Draw.create(drawData);
    for (let i = 1; i <= drawData.ticketsSold; i++) {
      await Ticket.create({
        drawId: draw._id,
        userId: nehimi._id,
        selectedNumber: i,
        pricePaid: draw.ticketPrice,
        ticketCode: `2B-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        status: "ACTIVE"
      });
    }
  }

  console.log("✅ Seed completed successfully! All old records cleared and new phone-only users created.");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
