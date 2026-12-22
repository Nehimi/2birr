import jwt from "jsonwebtoken";
import { getEnv } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError, ErrorCodes } from "../utils/errors.js";

export const AUTH_COOKIE_NAME = "twobirr_token";

export function signAuthToken(user) {
  const { jwtSecret } = getEnv();
  return jwt.sign(
    { sub: String(user._id), role: user.role },
    jwtSecret,
    { expiresIn: "7d" }
  );
}

export function setAuthCookie(res, token) {
  const { nodeEnv } = getEnv();
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: nodeEnv === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
  });
}

export function clearAuthCookie(res) {
  const { nodeEnv } = getEnv();
  res.clearCookie(AUTH_COOKIE_NAME, {
    path: "/",
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: nodeEnv === "production" ? "none" : "lax"
  });
}

export async function requireAuth(req, _res, next) {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const token = cookieToken || bearerToken;

    if (!token) {
      return next(new AppError(401, ErrorCodes.UNAUTHENTICATED, "Authentication required."));
    }

    const { jwtSecret } = getEnv();
    const payload = jwt.verify(token, jwtSecret);
    const user = await User.findById(payload.sub);

    if (!user || user.status !== "active") {
      return next(new AppError(401, ErrorCodes.UNAUTHENTICATED, "Session is invalid or account suspended."));
    }

    req.user = user;
    return next();
  } catch {
    return next(new AppError(401, ErrorCodes.UNAUTHENTICATED, "Invalid or expired session."));
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== "admin") {
    return next(new AppError(403, ErrorCodes.FORBIDDEN, "Administrator access required."));
  }
  return next();
}
