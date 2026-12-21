import mongoose from "mongoose";

const depositSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    amount: {
      type: Number,
      required: true,
      min: 2,
      max: 100000
    },
    paymentMethod: {
      type: String,
      enum: ["TELEBIRR", "CBE_BIRR", "CBE_BANK", "OTHER"],
      required: true
    },
    transactionRef: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },
    screenshotUrl: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true
    },
    adminNote: {
      type: String,
      trim: true,
      default: ""
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

depositSchema.index({ userId: 1, createdAt: -1 });
depositSchema.index({ status: 1, createdAt: -1 });

export const Deposit = mongoose.model("Deposit", depositSchema);
