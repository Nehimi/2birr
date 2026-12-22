import express from "express";
import { z } from "zod";
import { getEnv } from "../config/env.js";
import { Deposit } from "../models/Deposit.js";
import { Withdrawal } from "../models/Withdrawal.js";
import { User } from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadDepositScreenshot } from "../middleware/upload.js";
import { AppError, ErrorCodes } from "../utils/errors.js";
import { notifyTelegramDeposit } from "../services/telegramService.js";

const router = express.Router();

const depositSchema = z.object({
  amount: z.coerce.number().min(2, "Minimum deposit is 2 ETB.").max(100000),
  paymentMethod: z.enum(["TELEBIRR", "CBE_BANK"]),
  transactionRef: z.string().trim().min(3, "Transaction reference is required.").max(100)
});

const withdrawalSchema = z.object({
  amount: z.coerce.number().min(10, "Minimum withdrawal is 10 ETB.").max(100000),
  payoutMethod: z.enum(["TELEBIRR", "CBE_BANK"]),
  accountInfo: z.string().trim().regex(/^\d{9,16}$/, "Account or phone number must contain only numbers (9 to 16 digits).")
});

router.get("/payment-accounts", (_req, res) => {
  const { paymentAccounts } = getEnv();
  return res.status(200).json({ paymentAccounts });
});

router.post(
  "/deposits",
  requireAuth,
  uploadDepositScreenshot.single("screenshot"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return next(
          new AppError(400, ErrorCodes.VALIDATION_ERROR, "Payment screenshot image is required.")
        );
      }

      const parsed = depositSchema.safeParse(req.body);
      if (!parsed.success) {
        return next(
          new AppError(
            400,
            ErrorCodes.VALIDATION_ERROR,
            "Invalid deposit details.",
            parsed.error.flatten().fieldErrors
          )
        );
      }

      const existingRef = await Deposit.findOne({ transactionRef: parsed.data.transactionRef });
      if (existingRef) {
        return next(
          new AppError(
            409,
            ErrorCodes.DUPLICATE_REFERENCE,
            "This transaction reference has already been submitted."
          )
        );
      }

      const deposit = await Deposit.create({
        userId: req.user._id,
        amount: parsed.data.amount,
        paymentMethod: parsed.data.paymentMethod,
        transactionRef: parsed.data.transactionRef,
        screenshotUrl: "telegram-cloud",
        status: "PENDING"
      });

      notifyTelegramDeposit({
        deposit,
        user: req.user,
        fileBuffer: req.file.buffer,
        fileName: req.file.originalname
      }).catch(() => {});

      return res.status(201).json({ deposit });
    } catch (err) {
      return next(err);
    }
  }
);

router.get("/deposits", requireAuth, async (req, res, next) => {
  try {
    const deposits = await Deposit.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    return res.status(200).json({ items: deposits });
  } catch (err) {
    return next(err);
  }
});

router.post("/withdrawals", requireAuth, async (req, res, next) => {
  try {
    const parsed = withdrawalSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError(
          400,
          ErrorCodes.VALIDATION_ERROR,
          "Invalid withdrawal details.",
          parsed.error.flatten().fieldErrors
        )
      );
    }

    const { amount, payoutMethod, accountInfo } = parsed.data;
    const updatedUser = await User.findOneAndUpdate(
      { _id: req.user._id, walletBalance: { $gte: amount } },
      { $inc: { walletBalance: -amount } },
      { new: true }
    );

    if (!updatedUser) {
      return next(
        new AppError(400, ErrorCodes.INSUFFICIENT_BALANCE, "Insufficient wallet balance for withdrawal.")
      );
    }

    const withdrawal = await Withdrawal.create({
      userId: req.user._id,
      amount,
      payoutMethod,
      accountInfo,
      status: "PENDING"
    });

    return res.status(201).json({
      withdrawal,
      walletBalance: updatedUser.walletBalance
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/withdrawals", requireAuth, async (req, res, next) => {
  try {
    const withdrawals = await Withdrawal.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    return res.status(200).json({ items: withdrawals });
  } catch (err) {
    return next(err);
  }
});

export default router;
