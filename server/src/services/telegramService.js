import fs from "node:fs";
import path from "node:path";

/**
 * Sends a newly uploaded web deposit screenshot to the configured Telegram channel
 * (e.g. @tibeb_pre_engineering) and/or admin IDs with Approve/Reject inline buttons.
 * No-ops gracefully when TELEGRAM_BOT_TOKEN is not configured.
 */
export async function notifyTelegramDeposit({ deposit, user, filePath }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  const targets = new Set();
  if (process.env.TELEGRAM_TARGET_CHANNEL) {
    targets.add(process.env.TELEGRAM_TARGET_CHANNEL);
  }
  if (process.env.TELEGRAM_ADMIN_IDS) {
    for (const id of process.env.TELEGRAM_ADMIN_IDS.split(",")) {
      const trimmed = id.trim();
      if (trimmed) targets.add(trimmed);
    }
  }
  if (targets.size === 0) return;

  const caption = [
    "📸 *New Web Deposit Screenshot*",
    `👤 User: *${user.fullName}* (${user.email})`,
    `📱 Phone: ${user.phone}`,
    `💵 Amount: *${deposit.amount} ETB*`,
    `💳 Method: ${deposit.paymentMethod}`,
    `🔖 Ref: \`${deposit.transactionRef}\``,
    `🆔 Deposit ID: \`${deposit._id}\``,
  ].join("\n");

  const replyMarkup = JSON.stringify({
    inline_keyboard: [
      [
        { text: "✅ Approve", callback_data: `approve_dep:${deposit._id}` },
        { text: "❌ Reject", callback_data: `reject_dep:${deposit._id}` },
      ],
    ],
  });

  const hasFile = filePath && fs.existsSync(filePath);
  const fileBytes = hasFile ? fs.readFileSync(filePath) : null;
  const fileName = hasFile ? path.basename(filePath) : "screenshot.png";

  for (const chatId of targets) {
    try {
      if (fileBytes) {
        const form = new FormData();
        form.append("chat_id", chatId);
        form.append("caption", caption);
        form.append("parse_mode", "Markdown");
        form.append("reply_markup", replyMarkup);
        form.append("photo", new Blob([fileBytes]), fileName);

        await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
          method: "POST",
          body: form,
        });
      } else {
        await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: caption,
            parse_mode: "Markdown",
            reply_markup: JSON.parse(replyMarkup),
          }),
        });
      }
    } catch {
      // Never fail the HTTP deposit request if Telegram is unreachable
    }
  }
}
