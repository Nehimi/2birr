import TelegramBot from "node-telegram-bot-api";
import { Deposit } from "../models/Deposit.js";

/**
 * Sends a newly uploaded web deposit screenshot directly to Telegram admin channel/group
 * and/or admin IDs with Approve/Reject inline buttons, using node-telegram-bot-api and in-memory buffer.
 * Captures the resulting Telegram file_id so the admin bot can also display the photo in Pending Deposits.
 * No-ops gracefully when TELEGRAM_TOKEN is not configured.
 */
export async function notifyTelegramDeposit({ deposit, user, fileBuffer, fileName }) {
  const token = process.env.TELEGRAM_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  const bot = new TelegramBot(token);

  const targets = new Set();
  const adminChannel = process.env.ADMIN_CHANNEL_ID || process.env.TELEGRAM_TARGET_CHANNEL;
  if (adminChannel) {
    for (const ch of adminChannel.split(",")) {
      const trimmed = ch.trim();
      if (trimmed) targets.add(trimmed);
    }
  }
  const adminIds = process.env.ADMIN_IDS || process.env.TELEGRAM_ADMIN_IDS;
  if (adminIds) {
    for (const id of adminIds.split(",")) {
      const trimmed = id.trim();
      if (trimmed) targets.add(trimmed);
    }
  }
  if (targets.size === 0) return;

  const caption = [
    "📸 ከድረ-ገጽ (Website) የተላከ አዲስ የክፍያ ምስል",
    `👤 ተጠቃሚ፡ ${user.fullName}`,
    `📱 ስልክ፡ ${user.phone || "-"}`,
    `💵 መጠን፡ ${deposit.amount} ብር`,
    `💳 የክፍያ ዘዴ፡ ${deposit.paymentMethod}`,
    `🔖 የግብይት መለያ፡ ${deposit.transactionRef}`,
    `🆔 የክፍያ ID: ${deposit._id}`,
  ].join("\n");

  const reply_markup = {
    inline_keyboard: [
      [
        { text: "✅ አጽድቅ (Approve)", callback_data: `approve_dep:${deposit._id}` },
        { text: "❌ አልቀበልም (Reject)", callback_data: `reject_dep:${deposit._id}` },
      ],
    ],
  };

  let capturedFileId = null;

  for (const chatId of targets) {
    try {
      if (fileBuffer) {
        const sent = await bot.sendPhoto(
          chatId,
          fileBuffer,
          { caption, reply_markup },
          { filename: fileName || "screenshot.png", contentType: "image/png" }
        );

        if (sent?.photo) {
          const photos = sent.photo;
          const bestPhoto = photos[photos.length - 1];
          if (bestPhoto?.file_id && !capturedFileId) {
            capturedFileId = bestPhoto.file_id;
          }
        }
      } else {
        await bot.sendMessage(chatId, caption, { reply_markup });
      }
    } catch (err) {
      console.error("[TELEGRAM] Error sending web deposit notification:", err.message);
    }
  }

  if (capturedFileId) {
    try {
      await Deposit.updateOne(
        { _id: deposit._id },
        { $set: { screenshotUrl: `telegram-file:${capturedFileId}` } }
      );
    } catch {}
  }
}
