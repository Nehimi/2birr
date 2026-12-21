import dotenv from "dotenv";

dotenv.config();

export function getEnv() {
  const nodeEnv = process.env.NODE_ENV || "development";
  const port = Number(process.env.PORT || 5000);
  const mongodbUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/twobirr";
  const jwtSecret =
    process.env.JWT_SECRET ||
    (nodeEnv === "test"
      ? "test-jwt-secret-key-at-least-32-characters-long"
      : "");
  const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be configured and at least 32 characters long.");
  }

  return {
    nodeEnv,
    port,
    mongodbUri,
    jwtSecret,
    clientOrigin,
    paymentAccounts: {
      telebirr: process.env.TELEBIRR_ACCOUNT || "0911-000-000 (2Birr Ethiopia)",
      cbeBirr: process.env.CBE_BIRR_ACCOUNT || "0911-000-000 (2Birr)",
      cbeBank: process.env.CBE_BANK_ACCOUNT || "1000-1234-56789 (Commercial Bank of Ethiopia)"
    }
  };
}
