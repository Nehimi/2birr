import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    emailNormalized: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    walletBalance: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
  },
  { timestamps: true }
);

const depositSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 2, max: 100000 },
    paymentMethod: { type: String, enum: ["TELEBIRR", "CBE_BIRR", "CBE_BANK", "OTHER"], required: true },
    transactionRef: { type: String, required: true, trim: true, unique: true },
    screenshotUrl: { type: String, required: true },
    status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING", index: true },
    adminNote: { type: String, trim: true, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const withdrawalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 10, max: 100000 },
    payoutMethod: { type: String, enum: ["TELEBIRR", "CBE_BIRR", "CBE_BANK"], required: true },
    accountInfo: { type: String, required: true, trim: true },
    status: { type: String, enum: ["PENDING", "PAID", "REJECTED"], default: "PENDING", index: true },
    payoutRef: { type: String, trim: true, default: "" },
    adminNote: { type: String, trim: true, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const drawSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    ticketPrice: { type: Number, required: true, default: 2 },
    prizeAmount: { type: Number, required: true },
    minNumber: { type: Number, required: true, default: 1 },
    maxNumber: { type: Number, required: true, default: 100 },
    maxTickets: { type: Number, required: true, default: 100 },
    ticketsSold: { type: Number, default: 0 },
    status: { type: String, enum: ["DRAFT", "OPEN", "CLOSED", "RESULT_READY", "PUBLISHED"], default: "DRAFT" },
    opensAt: { type: Date, required: true },
    closesAt: { type: Date, required: true },
    winningNumber: { type: Number, default: null },
  },
  { timestamps: true }
);

const auditEventSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, trim: true },
    targetType: { type: String, required: true, trim: true },
    targetId: { type: String, required: true, trim: true },
    requestId: { type: String, default: "" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const telegramLinkSchema = new mongoose.Schema(
  {
    telegramId: { type: String, required: true, unique: true, index: true },
    telegramUsername: { type: String, default: "" },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const ticketSchema = new mongoose.Schema(
  {
    drawId: { type: mongoose.Schema.Types.ObjectId, ref: "Draw", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    selectedNumber: { type: Number, required: true },
    pricePaid: { type: Number, required: true, min: 1 },
    ticketCode: { type: String, required: true, unique: true },
    status: { type: String, enum: ["ACTIVE", "WON", "LOST"], default: "ACTIVE" },
    prizeWon: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ticketSchema.index({ drawId: 1, selectedNumber: 1 }, { unique: true });

export const User = mongoose.model("User", userSchema);
export const Deposit = mongoose.model("Deposit", depositSchema);
export const Withdrawal = mongoose.model("Withdrawal", withdrawalSchema);
export const Draw = mongoose.model("Draw", drawSchema);
export const Ticket = mongoose.model("Ticket", ticketSchema);
export const AuditEvent = mongoose.model("AuditEvent", auditEventSchema);
export const TelegramLink = mongoose.model("TelegramLink", telegramLinkSchema);
