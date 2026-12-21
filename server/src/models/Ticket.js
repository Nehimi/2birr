import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
  {
    drawId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Draw",
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    selectedNumber: {
      type: Number,
      required: true
    },
    pricePaid: {
      type: Number,
      required: true,
      min: 1
    },
    ticketCode: {
      type: String,
      required: true,
      unique: true
    },
    status: {
      type: String,
      enum: ["ACTIVE", "WON", "LOST"],
      default: "ACTIVE"
    },
    prizeWon: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

ticketSchema.index({ drawId: 1, selectedNumber: 1 }, { unique: true });
ticketSchema.index({ userId: 1, createdAt: -1 });
ticketSchema.index({ drawId: 1, createdAt: -1 });

export const Ticket = mongoose.model("Ticket", ticketSchema);
