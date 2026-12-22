import crypto from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Draw } from "../models/Draw.js";
import { Ticket } from "../models/Ticket.js";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { AppError, ErrorCodes } from "../utils/errors.js";

const router = express.Router();

const buyTicketSchema = z.object({
  selectedNumber: z.coerce.number().int("Selected number must be a whole number.")
});

function sanitizePublicDraw(draw) {
  return {
    id: String(draw._id),
    title: draw.title,
    description: draw.description,
    ticketPrice: draw.ticketPrice,
    prizeAmount: draw.prizeAmount,
    minNumber: draw.minNumber,
    maxNumber: draw.maxNumber,
    maxTickets: draw.maxTickets,
    ticketsSold: draw.ticketsSold,
    status: draw.status,
    opensAt: draw.opensAt,
    closesAt: draw.closesAt,
    publishedAt: draw.publishedAt,
    winningNumber: draw.status === "PUBLISHED" ? draw.winningNumber : null
  };
}

router.get("/draws", async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status).toUpperCase() : null;
    const filter = { status: { $ne: "DRAFT" } };
    if (status && ["OPEN", "CLOSED", "RESULT_READY", "PUBLISHED"].includes(status)) {
      filter.status = status;
    }

    const draws = await Draw.find(filter).sort({ opensAt: 1, _id: 1 }).limit(50);
    return res.status(200).json({ items: draws.map(sanitizePublicDraw) });
  } catch (err) {
    return next(err);
  }
});

router.get("/draws/:drawId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.drawId)) {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "Draw not found."));
    }
    const draw = await Draw.findById(req.params.drawId);
    if (!draw || draw.status === "DRAFT") {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "Draw not found."));
    }

    const takenDocs = await Ticket.find({ drawId: draw._id }).select("selectedNumber -_id");
    const takenNumbers = takenDocs.map((t) => t.selectedNumber);

    return res.status(200).json({
      draw: sanitizePublicDraw(draw),
      takenNumbers
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/results", async (_req, res, next) => {
  try {
    const draws = await Draw.find({ status: "PUBLISHED" })
      .sort({ publishedAt: -1, _id: -1 })
      .limit(50);

    const items = await Promise.all(
      draws.map(async (draw) => {
        const base = sanitizePublicDraw(draw);
        let winnerName = null;
        let winnerPhone = null;
        if (draw.winningNumber != null) {
          const winningTicket = await Ticket.findOne({
            drawId: draw._id,
            selectedNumber: draw.winningNumber
          }).populate("userId", "fullName phone");
          if (winningTicket && winningTicket.userId) {
            winnerName = winningTicket.userId.fullName;
            winnerPhone = winningTicket.userId.phone;
          }
        }
        return {
          ...base,
          winnerName: winnerName || "አሸናፊ አልተገኘም",
          winnerPhone: winnerPhone || "-"
        };
      })
    );

    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
});

router.post("/draws/:drawId/tickets", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.drawId)) {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "Draw not found."));
    }

    const parsed = buyTicketSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError(400, ErrorCodes.VALIDATION_ERROR, "Invalid ticket number."));
    }
    const { selectedNumber } = parsed.data;

    const draw = await Draw.findById(req.params.drawId);
    if (!draw || draw.status === "DRAFT") {
      return next(new AppError(404, ErrorCodes.RESOURCE_NOT_FOUND, "Draw not found."));
    }

    const now = new Date();
    if (draw.status !== "OPEN" || now < draw.opensAt || now > draw.closesAt) {
      return next(new AppError(409, ErrorCodes.DRAW_CLOSED, "This draw is not currently open for tickets."));
    }

    if (selectedNumber < draw.minNumber || selectedNumber > draw.maxNumber) {
      return next(
        new AppError(
          422,
          ErrorCodes.VALIDATION_ERROR,
          `Number must be between ${draw.minNumber} and ${draw.maxNumber}.`
        )
      );
    }

    // 1. Atomically deduct ticketPrice from user's wallet
    const debitedUser = await User.findOneAndUpdate(
      { _id: req.user._id, walletBalance: { $gte: draw.ticketPrice } },
      { $inc: { walletBalance: -draw.ticketPrice } },
      { new: true }
    );

    if (!debitedUser) {
      return next(
        new AppError(
          400,
          ErrorCodes.INSUFFICIENT_BALANCE,
          `Insufficient balance. You need at least ${draw.ticketPrice} ETB to buy a ticket.`
        )
      );
    }

    // 2. Atomically reserve a ticket slot on the draw
    const reservedDraw = await Draw.findOneAndUpdate(
      {
        _id: draw._id,
        status: "OPEN",
        opensAt: { $lte: now },
        closesAt: { $gte: now },
        ticketsSold: { $lt: draw.maxTickets }
      },
      { $inc: { ticketsSold: 1 } },
      { new: true }
    );

    if (!reservedDraw) {
      await User.updateOne({ _id: req.user._id }, { $inc: { walletBalance: draw.ticketPrice } });
      return next(new AppError(409, ErrorCodes.DRAW_CLOSED, "Draw is closed or sold out."));
    }

    // 3. Create unique ticket for (drawId, selectedNumber)
    try {
      const ticketCode = `2B-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const ticket = await Ticket.create({
        drawId: draw._id,
        userId: req.user._id,
        selectedNumber,
        pricePaid: draw.ticketPrice,
        ticketCode
      });

      return res.status(201).json({
        ticket,
        walletBalance: debitedUser.walletBalance
      });
    } catch (createErr) {
      // Rollback draw count and wallet on duplicate number or creation failure
      await Draw.updateOne({ _id: draw._id }, { $inc: { ticketsSold: -1 } });
      await User.updateOne({ _id: req.user._id }, { $inc: { walletBalance: draw.ticketPrice } });

      if (createErr && createErr.code === 11000) {
        return next(
          new AppError(
            409,
            ErrorCodes.TICKET_NUMBER_TAKEN,
            `Number ${selectedNumber} is already taken in this draw. Please choose another number.`
          )
        );
      }
      throw createErr;
    }
  } catch (err) {
    return next(err);
  }
});

router.get("/me/tickets", requireAuth, async (req, res, next) => {
  try {
    const tickets = await Ticket.find({ userId: req.user._id })
      .populate("drawId", "title status ticketPrice prizeAmount closesAt publishedAt winningNumber")
      .sort({ createdAt: -1 })
      .limit(100);

    const items = tickets.map((t) => {
      const d = t.drawId;
      return {
        id: String(t._id),
        ticketCode: t.ticketCode,
        selectedNumber: t.selectedNumber,
        pricePaid: t.pricePaid,
        status: t.status,
        prizeWon: t.prizeWon,
        createdAt: t.createdAt,
        draw: d
          ? {
              id: String(d._id),
              title: d.title,
              status: d.status,
              prizeAmount: d.prizeAmount,
              closesAt: d.closesAt,
              publishedAt: d.publishedAt,
              winningNumber: d.status === "PUBLISHED" ? d.winningNumber : null
            }
          : null
      };
    });

    return res.status(200).json({ items });
  } catch (err) {
    return next(err);
  }
});

export default router;
