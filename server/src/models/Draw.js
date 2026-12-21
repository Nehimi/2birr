import mongoose from "mongoose";

const drawSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500
    },
    ticketPrice: {
      type: Number,
      required: true,
      default: 2,
      min: 1
    },
    prizeAmount: {
      type: Number,
      required: true,
      min: 1
    },
    minNumber: {
      type: Number,
      required: true,
      default: 1
    },
    maxNumber: {
      type: Number,
      required: true,
      default: 100
    },
    maxTickets: {
      type: Number,
      required: true,
      default: 100,
      min: 1
    },
    ticketsSold: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: ["DRAFT", "OPEN", "CLOSED", "RESULT_READY", "PUBLISHED"],
      default: "DRAFT"
    },
    opensAt: {
      type: Date,
      required: true
    },
    closesAt: {
      type: Date,
      required: true
    },
    winningNumber: {
      type: Number,
      default: null
    },
    simulatedAt: {
      type: Date,
      default: null
    },
    simulatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    publishedAt: {
      type: Date,
      default: null
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

drawSchema.index({ status: 1, opensAt: 1 });

export const Draw = mongoose.model("Draw", drawSchema);
