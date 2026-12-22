import express from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models/User.js";
import { requireAuth, signAuthToken, setAuthCookie, clearAuthCookie } from "../middleware/auth.js";
import { AppError, ErrorCodes } from "../utils/errors.js";

const router = express.Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(80),
  phone: z.string().trim().regex(/^(?:\+251|251|0)?[97]\d{8}$/, "Valid Ethiopian phone number is required (e.g., 0911223344)."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128)
});

const loginSchema = z.object({
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  identifier: z.string().trim().optional(),
  password: z.string().min(1, "Password is required.")
}).refine((data) => data.phone || data.email || data.identifier, {
  message: "Phone or email is required."
});

function toSafeUser(user) {
  return {
    id: String(user._id),
    fullName: user.fullName,
    phone: user.phone,
    role: user.role,
    walletBalance: user.walletBalance,
    status: user.status,
    createdAt: user.createdAt
  };
}

router.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        new AppError(
          400,
          ErrorCodes.VALIDATION_ERROR,
          "Invalid registration details.",
          parsed.error.flatten().fieldErrors
        )
      );
    }

    const { fullName, phone, password } = parsed.data;

    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      return next(new AppError(409, ErrorCodes.DUPLICATE_EMAIL, "An account with this phone number already exists."));
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      fullName,
      phone,
      passwordHash,
      role: "user",
      walletBalance: 0
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({ user: toSafeUser(user), token });
  } catch (err) {
    return next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError(400, ErrorCodes.VALIDATION_ERROR, "Phone/email and password are required."));
    }

    const { phone, email, identifier } = parsed.data;
    const loginKey = phone || email || identifier;
    const query = loginKey.includes("@") ? { email: loginKey } : { phone: loginKey };

    const user = await User.findOne(query).select("+passwordHash");

    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return next(new AppError(401, ErrorCodes.UNAUTHENTICATED, "Invalid phone/email or password."));
    }

    if (user.status !== "active") {
      return next(new AppError(403, ErrorCodes.FORBIDDEN, "This account is suspended."));
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({ user: toSafeUser(user), token });
  } catch (err) {
    return next(err);
  }
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  return res.status(200).json({ user: toSafeUser(req.user) });
});

export default router;
