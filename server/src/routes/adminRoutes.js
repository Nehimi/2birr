import crypto from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { Deposit } from "../models/Deposit.js";
import { Withdrawal } from "../models/Withdrawal.js";
import { Draw } from "../models/Draw.js";
import { Ticket } from "../models/Ticket.js";
import { User } from "../models/User.js";
import { AuditEvent } from "../models/AuditEvent.js";
import { recordAudit } from "../services/auditService.js";
import { AppError, ErrorCodes } from "../utils/errors.js";

const router = express.Router();
router.use(requireAuth, requireAdmin);

const createDrawSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(500).optional().default(""),
  ticketPrice: z.coerce.number().min(1).default(2),
  prizeAmount: z.coerce.number().min(1),
  minNumber: z.coerce.number().int().min(0).default(1),
  maxNumber: z.coerce.number().int().min(1).default(100),
  maxTickets: z.coerce.number().int().min(1).default(100),
  opensAt: z.coerce.date(),
  closesAt: z.coerce.date()
});

// --- DEPOSITS (SCREENSHOT VERIFICATION) ---
router.get("/deposits", async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status).toUpperCase() : null;
    const filter = status && ["PENDING", "APPROVED", "REJECTED"].includes(status) ? { status } : {};
    const items = await Deposit.find(filter)
      .populate("userId", "fullName email walletBalance")
      .sort({ createdAt: -1 })
      .limit(100);
    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
});

router.post("/deposits/:depositId/approve", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.depositId)) {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "Deposit not found."));
    }

    const deposit = await Deposit.findOneAndUpdate(
      { _id: req.params.depositId, status: "PENDING" },
      {
        $set: {
          status: "APPROVED",
          adminNote: String(req.body?.adminNote || "Verified screenshot"),
          reviewedBy: req.user._id,
          reviewedAt: new Date()
        }
      },
      { new: true }
    );

    if (!deposit) {
      return next(new AppError(409, ErrorCodes.INVALID_STATE_TRANSITION, "Deposit is not pending or does not exist."));
    }

    const updatedUser = await User.findByIdAndUpdate(
      deposit.userId,
      { $inc: { walletBalance: deposit.amount } },
      { new: true }
    );

    await recordAudit({
      actorId: req.user._id,
      action: "DEPOSIT_APPROVED",
      targetType: "Deposit",
      targetId: deposit._id,
      requestId: req.requestId,
      metadata: { amount: deposit.amount, userId: String(deposit.userId), transactionRef: deposit.transactionRef }
    });

    return res.status(200).json({
      deposit,
      userWalletBalance: updatedUser?.walletBalance ?? null
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/deposits/:depositId/reject", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.depositId)) {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "Deposit not found."));
    }

    const deposit = await Deposit.findOneAndUpdate(
      { _id: req.params.depositId, status: "PENDING" },
      {
        $set: {
          status: "REJECTED",
          adminNote: String(req.body?.adminNote || "Screenshot or reference could not be verified"),
          reviewedBy: req.user._id,
          reviewedAt: new Date()
        }
      },
      { new: true }
    );

    if (!deposit) {
      return next(new AppError(409, ErrorCodes.INVALID_STATE_TRANSITION, "Deposit is not pending or does not exist."));
    }

    await recordAudit({
      actorId: req.user._id,
      action: "DEPOSIT_REJECTED",
      targetType: "Deposit",
      targetId: deposit._id,
      requestId: req.requestId,
      metadata: { amount: deposit.amount, reason: deposit.adminNote }
    });

    return res.status(200).json({ deposit });
  } catch (err) {
    return next(err);
  }
});

// --- WITHDRAWALS ---
router.get("/withdrawals", async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status).toUpperCase() : null;
    const filter = status && ["PENDING", "PAID", "REJECTED"].includes(status) ? { status } : {};
    const items = await Withdrawal.find(filter)
      .populate("userId", "fullName email")
      .sort({ createdAt: -1 })
      .limit(100);
    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
});

router.post("/withdrawals/:withdrawalId/pay", async (req, res, next) => {
  try {
    const withdrawal = await Withdrawal.findOneAndUpdate(
      { _id: req.params.withdrawalId, status: "PENDING" },
      {
        $set: {
          status: "PAID",
          payoutRef: String(req.body?.payoutRef || ""),
          adminNote: String(req.body?.adminNote || "Paid"),
          reviewedBy: req.user._id,
          reviewedAt: new Date()
        }
      },
      { new: true }
    );
    if (!withdrawal) {
      return next(new AppError(409, ErrorCodes.INVALID_STATE_TRANSITION, "Withdrawal is not pending."));
    }

    await recordAudit({
      actorId: req.user._id,
      action: "WITHDRAWAL_PAID",
      targetType: "Withdrawal",
      targetId: withdrawal._id,
      requestId: req.requestId,
      metadata: { amount: withdrawal.amount, payoutRef: withdrawal.payoutRef }
    });
    return res.status(200).json({ withdrawal });
  } catch (err) {
    return next(err);
  }
});

router.post("/withdrawals/:withdrawalId/reject", async (req, res, next) => {
  try {
    const withdrawal = await Withdrawal.findOneAndUpdate(
      { _id: req.params.withdrawalId, status: "PENDING" },
      {
        $set: {
          status: "REJECTED",
          adminNote: String(req.body?.adminNote || "Rejected"),
          reviewedBy: req.user._id,
          reviewedAt: new Date()
        }
      },
      { new: true }
    );
    if (!withdrawal) {
      return next(new AppError(409, ErrorCodes.INVALID_STATE_TRANSITION, "Withdrawal is not pending."));
    }

    await User.updateOne({ _id: withdrawal.userId }, { $inc: { walletBalance: withdrawal.amount } });

    await recordAudit({
      actorId: req.user._id,
      action: "WITHDRAWAL_REJECTED",
      targetType: "Withdrawal",
      targetId: withdrawal._id,
      requestId: req.requestId,
      metadata: { amount: withdrawal.amount, reason: withdrawal.adminNote }
    });
    return res.status(200).json({ withdrawal });
  } catch (err) {
    return next(err);
  }
});

// --- DRAWS ---
router.get("/draws", async (_req, res, next) => {
  try {
    const items = await Draw.find().sort({ createdAt: -1 }).limit(100);
    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
});

router.post("/draws", async (req, res, next) => {
  try {
    const parsed = createDrawSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError(400, ErrorCodes.VALIDATION_ERROR, "Invalid draw parameters.", parsed.error.flatten().fieldErrors)
      );
    }
    const d = parsed.data;
    if (d.opensAt >= d.closesAt) {
      return next(new AppError(422, ErrorCodes.VALIDATION_ERROR, "opensAt must be before closesAt."));
    }
    if (d.minNumber >= d.maxNumber) {
      return next(new AppError(422, ErrorCodes.VALIDATION_ERROR, "minNumber must be less than maxNumber."));
    }

    const draw = await Draw.create({
      ...d,
      status: "DRAFT",
      createdBy: req.user._id
    });

    await recordAudit({
      actorId: req.user._id,
      action: "DRAW_CREATED",
      targetType: "Draw",
      targetId: draw._id,
      requestId: req.requestId,
      metadata: { title: draw.title, ticketPrice: draw.ticketPrice, prizeAmount: draw.prizeAmount }
    });

    return res.status(201).json({ draw });
  } catch (err) {
    return next(err);
  }
});

router.post("/draws/:drawId/open", async (req, res, next) => {
  try {
    const draw = await Draw.findOneAndUpdate(
      { _id: req.params.drawId, status: "DRAFT" },
      { $set: { status: "OPEN" } },
      { new: true }
    );
    if (!draw) {
      return next(new AppError(409, ErrorCodes.INVALID_STATE_TRANSITION, "Only DRAFT draws can be opened."));
    }
    await recordAudit({
      actorId: req.user._id,
      action: "DRAW_OPENED",
      targetType: "Draw",
      targetId: draw._id,
      requestId: req.requestId
    });
    return res.status(200).json({ draw });
  } catch (err) {
    return next(err);
  }
});

router.post("/draws/:drawId/close", async (req, res, next) => {
  try {
    const draw = await Draw.findOneAndUpdate(
      { _id: req.params.drawId, status: "OPEN" },
      { $set: { status: "CLOSED" } },
      { new: true }
    );
    if (!draw) {
      return next(new AppError(409, ErrorCodes.INVALID_STATE_TRANSITION, "Only OPEN draws can be closed."));
    }
    await recordAudit({
      actorId: req.user._id,
      action: "DRAW_CLOSED",
      targetType: "Draw",
      targetId: draw._id,
      requestId: req.requestId
    });
    return res.status(200).json({ draw });
  } catch (err) {
    return next(err);
  }
});

router.post("/draws/:drawId/simulate", async (req, res, next) => {
  try {
    const existing = await Draw.findById(req.params.drawId);
    if (!existing) {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "Draw not found."));
    }
    if (existing.status !== "CLOSED") {
      return next(new AppError(409, ErrorCodes.INVALID_STATE_TRANSITION, "Draw must be CLOSED before running draw selection."));
    }

    const winningNumber = crypto.randomInt(existing.minNumber, existing.maxNumber + 1);
    const draw = await Draw.findOneAndUpdate(
      { _id: existing._id, status: "CLOSED" },
      {
        $set: {
          status: "RESULT_READY",
          winningNumber,
          simulatedAt: new Date(),
          simulatedBy: req.user._id
        }
      },
      { new: true }
    );

    if (!draw) {
      return next(new AppError(409, ErrorCodes.INVALID_STATE_TRANSITION, "Concurrent draw state change detected."));
    }

    const winningTicket = await Ticket.findOne({ drawId: draw._id, selectedNumber: winningNumber }).populate(
      "userId",
      "fullName email"
    );

    await recordAudit({
      actorId: req.user._id,
      action: "DRAW_SIMULATED",
      targetType: "Draw",
      targetId: draw._id,
      requestId: req.requestId,
      metadata: { winningNumber }
    });

    return res.status(200).json({ draw, winningTicket });
  } catch (err) {
    return next(err);
  }
});

router.post("/draws/:drawId/publish", async (req, res, next) => {
  try {
    const draw = await Draw.findOneAndUpdate(
      { _id: req.params.drawId, status: "RESULT_READY" },
      {
        $set: {
          status: "PUBLISHED",
          publishedAt: new Date(),
          publishedBy: req.user._id
        }
      },
      { new: true }
    );

    if (!draw) {
      return next(
        new AppError(409, ErrorCodes.RESULT_ALREADY_PUBLISHED, "Draw must be in RESULT_READY state to publish.")
      );
    }

    // Settle tickets and credit winner's wallet if a ticket matched winningNumber
    const winningTicket = await Ticket.findOneAndUpdate(
      { drawId: draw._id, selectedNumber: draw.winningNumber, status: "ACTIVE" },
      { $set: { status: "WON", prizeWon: draw.prizeAmount } },
      { new: true }
    );

    if (winningTicket) {
      await User.updateOne(
        { _id: winningTicket.userId },
        { $inc: { walletBalance: draw.prizeAmount } }
      );
    }

    await Ticket.updateMany(
      { drawId: draw._id, status: "ACTIVE" },
      { $set: { status: "LOST" } }
    );

    await recordAudit({
      actorId: req.user._id,
      action: "DRAW_PUBLISHED",
      targetType: "Draw",
      targetId: draw._id,
      requestId: req.requestId,
      metadata: {
        winningNumber: draw.winningNumber,
        winnerTicketId: winningTicket ? String(winningTicket._id) : null
      }
    });

    return res.status(200).json({ draw, winningTicket });
  } catch (err) {
    return next(err);
  }
});

router.get("/audit-events", async (_req, res, next) => {
  try {
    const items = await AuditEvent.find()
      .populate("actorId", "fullName email")
      .sort({ createdAt: -1 })
      .limit(100);
    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
});

// --- USER MANAGEMENT (BLOCK / SUSPEND USER) ---
router.get("/users", async (_req, res, next) => {
  try {
    const users = await User.find({ role: { $ne: "admin" } }).sort({ createdAt: -1 }).limit(100);
    return res.status(200).json({ items: users });
  } catch (err) {
    return next(err);
  }
});

router.post("/users/:userId/toggle-status", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "User not found."));
    }

    const user = await User.findById(req.params.userId);
    if (!user || user.role === "admin") {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "User not found or is admin."));
    }

    const newStatus = user.status === "active" ? "suspended" : "active";
    user.status = newStatus;
    await user.save();

    await recordAudit({
      actorId: req.user._id,
      action: newStatus === "suspended" ? "USER_SUSPENDED" : "USER_ACTIVATED",
      targetType: "User",
      targetId: user._id,
      requestId: req.requestId,
      metadata: { phone: user.phone, newStatus }
    });

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
});

export default router;
