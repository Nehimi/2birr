import mongoose from "mongoose";

const withdrawalSchema = new mongoose.Schema(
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
      min: 10,
      max: 100000
    },
    payoutMethod: {
      type: String,
      enum: ["TELEBIRR", "CBE_BIRR", "CBE_BANK"],
      required: true
    },
    accountInfo: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    status: {
      type: String,
      enum: ["PENDING", "PAID", "REJECTED"],
      default: "PENDING",
      index: true
    },
    payoutRef: {
      type: String,
      trim: true,
      default: ""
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

withdrawalSchema.index({ userId: 1, createdAt: -1 });

export const Withdrawal = mongoose.model("Withdrawal", withdrawalSchema);
