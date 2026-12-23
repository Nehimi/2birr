

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import TelegramBot from "node-telegram-bot-api";
import bcrypt from "bcryptjs";
import express from "express";
import { User, Deposit, Withdrawal, Draw, Ticket, AuditEvent, TelegramLink } from "./models.js";

dotenv.config();

const webApp = express();
const PORT = process.env.PORT || 3000;
webApp.get("/", (_req, res) => res.send("Lebuna Telegram Bot is running."));
webApp.get("/health", (_req, res) => res.status(200).json({ status: "ok" }));
webApp.listen(PORT, () => {
  console.log(`Telegram Bot keep-alive web server listening on port ${PORT}`);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, "../server/uploads/deposits");
const BANNER_PATH = path.resolve(__dirname, "./assets/banner.jpg");

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS & CONFIG
// ─────────────────────────────────────────────────────────────────────────────
const CONFIG = {
  TELEGRAM_TOKEN: process.env.TELEGRAM_TOKEN,
  ADMINS: process.env.ADMIN_IDS
    ? new Set(
        process.env.ADMIN_IDS.split(",")
          .map((id) => id.trim())
          .filter(Boolean)
      )
    : new Set(),
  TARGET_CHANNEL_ID: process.env.TARGET_CHANNEL_ID || "@liddonotes",
  ADMIN_CHANNEL_ID: process.env.ADMIN_CHANNEL_ID || "",
  TARGET_CHANNELS: process.env.TARGET_CHANNELS
    ? process.env.TARGET_CHANNELS.split(",").map((c) => c.trim()).filter(Boolean)
    : ["@liddonotes", "@TheDevOffice"],
  MONGODB_URI: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/twobirr",
  TELEBIRR_ACCOUNT: process.env.TELEBIRR_ACCOUNT || "Configured in 2Birr.com",
  CBE_BANK_ACCOUNT: process.env.CBE_BANK_ACCOUNT || "Configured in 2Birr.com",
  WEBSITE_URL: process.env.WEBSITE_URL || "https://2birr.vercel.app",
};

if (!CONFIG.TELEGRAM_TOKEN || CONFIG.TELEGRAM_TOKEN === "your_telegram_bot_token_here") {
  console.error("[CRITICAL ERROR] Missing TELEGRAM_TOKEN in telegram-bot/.env");
  process.exit(1);
}

function escapeMarkdown(text) {
  return String(text || "").replace(/[_*[\]()~`>+\-=|{}.!]/g, "\\$&");
}

// ─────────────────────────────────────────────────────────────────────────────
// LOGGER UTILITY
// ─────────────────────────────────────────────────────────────────────────────
const Logger = {
  _fmt: (lvl, ctx, msg) => `[${new Date().toISOString()}] [${lvl}] [${ctx}] ${msg}`,
  info: (ctx, msg) => console.log(Logger._fmt(" INFO", ctx, msg)),
  warn: (ctx, msg) => console.warn(Logger._fmt(" WARN", ctx, msg)),
  error: (ctx, msg, err) => {
    console.error(Logger._fmt("ERROR", ctx, msg));
    if (err) console.error(err);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// MAIN BOT CLASS
// ─────────────────────────────────────────────────────────────────────────────
class TwoBirrBot {
  constructor() {
    this.bot = new TelegramBot(CONFIG.TELEGRAM_TOKEN, { polling: true });
    this.adminState = new Map(); // chatId -> { action, ...ctx }
    this.userState = new Map(); // chatId -> { action, ...ctx }
    this.chatMessages = new Map(); // chatId -> Set<messageId>
    this._wrapBotSenders();
    this._buildMenus();
  }

  async start() {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    await mongoose.connect(CONFIG.MONGODB_URI);
    Logger.info("MONGODB", "Connected to MongoDB.");
    await this.bot
      .setMyCommands([
        { command: "start", description: "🏠 ለቡና የዕድል ማዕከልን ክፈት" },
        { command: "play", description: "🎰 በንቁ ውድድሮች ተጫወት" },
        { command: "tickets", description: "🎟️ የእኔን ቲኬቶች ይመልከቱ" },
        { command: "wallet", description: "💰 የኪስ ቦርሳ እና ክፍያ" },
        { command: "winners", description: "🏆 የቅርብ ጊዜ አሸናፊዎች" },
        { command: "rules", description: "📜 የዕጣ ህጎች እና ደንቦች" },
        { command: "reset", description: "🔑 የሚስጥር ቁጥር መቀየሪያ" },
        { command: "clear", description: "🧹 የውይይት ታሪክ አጽዳ" },
      ])
      .catch(() => {});
    this._registerHandlers();
    Logger.info(
      "BOOT",
      `ለቡና (Lebuna) Telegram Bot ONLINE — Target channel: ${CONFIG.TARGET_CHANNEL_ID}`
    );
  }

  isAdmin(telegramId) {
    return CONFIG.ADMINS.has(String(telegramId));
  }

  async checkMembership(telegramId) {
    const channels = CONFIG.TARGET_CHANNELS || ["@liddonotes", "@TheDevOffice"];
    for (const channelId of channels) {
      try {
        const member = await this.bot.getChatMember(channelId, telegramId);
        const status = member?.status;
        if (!["creator", "administrator", "member"].includes(status)) {
          Logger.info("FORCE_SUB", `User ${telegramId} is not a member of ${channelId} (status: ${status})`);
          return false;
        }
      } catch (err) {
        Logger.warn("FORCE_SUB", `Could not verify membership in ${channelId}: ${err.message}`);
        return false;
      }
    }
    return true;
  }

  async sendMembershipPrompt(chatId) {
    const channels = CONFIG.TARGET_CHANNELS || ["@liddonotes", "@TheDevOffice"];
    const buttons = channels.map((ch, idx) => [
      { text: `📢 ቻናል ${idx + 1} ይቀላቀሉ (${ch})`, url: `https://t.me/${ch.replace("@", "")}` }
    ]);
    buttons.push([{ text: "✅ ተቀላቅያለሁ (Check Membership)", callback_data: "check_membership" }]);

    return this.bot.sendMessage(
      chatId,
      `⚠️ *እባክዎ መጀመሪያ ሁለቱንም ቻናሎች ይቀላቀሉ!*\n\nቦቱን ለመጠቀም እና በዕድል ውድድሮች ለመሳተፍ ሁለቱንም ቻናሎች መቀላቀል ግዴታ ነው።`,
      {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: buttons,
        },
      }
    );
  }

  _buildMenus() {
    this.menus = {
      adminMain: {
        inline_keyboard: [
          [{ text: "📸 Pending Deposits", callback_data: "admin_pending_deposits" }],
          [{ text: "💸 Pending Withdrawals", callback_data: "admin_pending_withdrawals" }],
          [{ text: "🔍 User Lookup", callback_data: "admin_search_user" }],
          [{ text: "🎰 Draws Overview", callback_data: "admin_draws" }],
          [{ text: "📊 Platform Stats", callback_data: "admin_stats" }],
          [{ text: "🌐Open Website", url: CONFIG.WEBSITE_URL }],
          [
            { text: "🎮 Play Mode", callback_data: "user_mode" },
            { text: "🧹Clean History", callback_data: "clean_history" },
          ],
        ],
      },
      userUnlinked: {
        inline_keyboard: [
          [{ text: "🔗 አካውንት አገናኝ (Link Account)", callback_data: "user_link" }],
          [{ text: "📸 የክፍያ ምስል ላክ (Send Screenshot)", callback_data: "user_quick_screenshot" }],
          [{ text: "🎰 ንቁ የዕድል መደቦች (Active Draws)", callback_data: "user_draws" }],
        ],
      },
      userLinked: {
        inline_keyboard: [
          [{ text: "🎰 ንቁ የዕድል መደቦች (Active Draws)", callback_data: "user_draws" }],
          [{ text: "🎟️ የእኔ ቲኬቶች (My Tickets)", callback_data: "user_my_tickets" }],
          [{ text: "📸 የክፍያ ምስል ይጫኑ (Submit Deposit)", callback_data: "user_submit_deposit" }],
          [{ text: "💸 ገንዘብ ማውጣት (Withdraw)", callback_data: "user_withdraw" }],
          [{ text: "💰 የኪስ ቦርሳ (My Wallet)", callback_data: "user_wallet" }],
          [{ text: "🔑 የሚስጥር ቁጥር መቀየሪያ", callback_data: "user_reset_pass" }],
          [{ text: "🔓 አካውንት አላቅቅ (Unlink Account)", callback_data: "user_unlink" }],
        ],
      },
      paymentMethods: {
        inline_keyboard: [
          [
            { text: "ቴሌብር (Telebirr)", callback_data: "pay_method:TELEBIRR" },
            { text: "ንግድ ባንክ (CBE Bank)", callback_data: "pay_method:CBE_BANK" },
          ],
          [{ text: "❌ ሰርዝ (Cancel)", callback_data: "cancel_flow" }],
        ],
      },
    };
  }

  // ── Message Tracking & Clean History ──────────────────────────────────────
  _trackMessage(chatId, messageId) {
    if (!chatId || !messageId) return;
    const key = String(chatId);
    if (!this.chatMessages.has(key)) this.chatMessages.set(key, new Set());
    const set = this.chatMessages.get(key);
    set.add(messageId);
    if (set.size > 100) {
      const oldest = set.values().next().value;
      set.delete(oldest);
    }
  }

  _wrapBotSenders() {
    const origSendMessage = this.bot.sendMessage.bind(this.bot);
    const origSendPhoto = this.bot.sendPhoto.bind(this.bot);
    this.bot.sendMessage = async (chatId, text, options) => {
      const sent = await origSendMessage(chatId, text, options);
      this._trackMessage(chatId, sent?.message_id);
      return sent;
    };
    this.bot.sendPhoto = async (chatId, photo, options, fileOptions) => {
      const sent = await origSendPhoto(chatId, photo, options, fileOptions);
      this._trackMessage(chatId, sent?.message_id);
      return sent;
    };
  }

  async _cleanHistory(chatId, latestMessageId, telegramId) {
    const key = String(chatId);
    const ids = new Set(this.chatMessages.get(key) || []);
    if (latestMessageId) {
      for (let id = latestMessageId; id > Math.max(1, latestMessageId - 40); id -= 1) {
        ids.add(id);
      }
    }
    this.chatMessages.delete(key);
    await Promise.allSettled(
      Array.from(ids).map((id) => this.bot.deleteMessage(chatId, id).catch(() => {}))
    );
    return this.sendStartMenu(chatId, telegramId);
  }

  // ── Menus & Helpers ───────────────────────────────────────────────────────
  _progressBar(sold, max) {
    const total = Math.max(1, max);
    const filled = Math.min(10, Math.round((sold / total) * 10));
    return "🟩".repeat(filled) + "⬜".repeat(10 - filled);
  }

  async _sendBannerOrText(chatId, text, replyMarkup) {
    if (fs.existsSync(BANNER_PATH)) {
      return this.bot.sendPhoto(chatId, BANNER_PATH, {
        caption: text,
        parse_mode: "Markdown",
        reply_markup: replyMarkup,
      });
    }
    return this.bot.sendMessage(chatId, text, {
      parse_mode: "Markdown",
      reply_markup: replyMarkup,
    });
  }

  async sendStartMenu(chatId, telegramId, forceUserMode = false, skipMembership = false) {
    const link = await TelegramLink.findOne({ telegramId: String(telegramId) }).populate("userId");
    const user = link?.userId || null;

    if (!user) {
      this.userState.set(chatId, { action: "register_fullname", reg: {} });
      return this._sendBannerOrText(
        chatId,
        "☕️🎰 **ለቡና | የዕድል መድረክ** 🎰☕️\n\nሰላም! 👋 ወደ ለቡና እንኳን በደህና መጡ።\n\nበ 2 ብር ብቻ ተጫውተው ትልልቅ የገንዘብ ሽልማቶችን የሚያሸንፉበት አስተማማኝ መድረክ!\n\nየእርስዎን አካውንት በጥቂት ሰከንዶች ውስጥ ለማዘጋጀት፦\n📝 እባክዎ መጀመሪያ **ሙሉ ስምዎን** (Full Name) ያስገቡልን፡",
        {
          inline_keyboard: [
            [{ text: "🔗 አካውንት ማገናኛ", callback_data: "user_link" }],
          ],
        }
      );
    }

    if (!skipMembership) {
      const isMember = await this.checkMembership(telegramId);
      if (!isMember) {
        return this.sendMembershipPrompt(chatId);
      }
    }

    if (!forceUserMode && this.isAdmin(telegramId)) {
      return this._sendBannerOrText(
        chatId,
        "🛡️ *ለቡና የአስተዳዳሪ መቆጣጠሪያ ማዕከል*\nከታች ከሚገኙት አማራጮች አንዱን ይምረጡ፡",
        this.menus.adminMain
      );
    }

    const [featuredDraw, recentPublished] = await Promise.all([
      Draw.findOne({ status: "OPEN" }).sort({ closesAt: 1, createdAt: -1 }),
      Draw.find({ status: "PUBLISHED" }).sort({ updatedAt: -1 }).limit(3),
    ]);

    const header = [
      "☕️🎰 **ለቡና | የዕድል መድረክ** 🎰☕️",
      "",
      `ሰላም *${escapeMarkdown(user.fullName)}*! 👋 ወደ ለቡና እንኳን በደህና መጡ።`,
      "",
      `👤 **የተጠቃሚ ስም:** ${escapeMarkdown(user.fullName)}`,
      `💰 **የኪስ ቦርሳ:** ${user.walletBalance} ብር`,
      "",
      "━━━━━━━━━━━━━━━━━━",
      "",
      "🔥 **ንቁ የዕጣ መረጃ**",
      ""
    ];

    if (featuredDraw) {
      const bar = this._progressBar(featuredDraw.ticketsSold, featuredDraw.maxTickets);
      header.push(
        `☕️ **${escapeMarkdown(featuredDraw.title)}**`,
        "",
        `🏆 የሽልማት መጠን: ${featuredDraw.prizeAmount} ብር`,
        `🎟️ የአንድ ቲኬት ዋጋ: ${featuredDraw.ticketPrice} ብር`,
        "",
        "📊 **የቲኬት ሁኔታ**",
        "",
        bar,
        "",
        `${featuredDraw.ticketsSold} / ${featuredDraw.maxTickets} ቲኬቶች`
      );
    } else {
      header.push("⏳ _አሁን ምንም ክፍት ዕጣ የለም — እባክዎ ቆይተው ይመለሱ!_");
    }

    header.push(
      "",
      "━━━━━━━━━━━━━━━━━━",
      "",
      "🏆 **የተረጋገጡ አሸናፊዎች**"
    );

    if (recentPublished.length > 0) {
      const medals = ["🥇", "🥈", "🥉"];
      for (let i = 0; i < recentPublished.length; i++) {
        const pubDraw = recentPublished[i];
        if (pubDraw.winningNumber != null) {
          const wt = await Ticket.findOne({ drawId: pubDraw._id, selectedNumber: pubDraw.winningNumber }).populate("userId", "fullName");
          const winnerName = wt?.userId?.fullName ? escapeMarkdown(wt.userId.fullName) : "አሸናፊ";
          header.push(
            "",
            `${medals[i] || "🏆"} ${winnerName}`,
            `💰 ${pubDraw.prizeAmount} ብር | ${escapeMarkdown(pubDraw.title)}`
          );
        }
      }
    } else {
      header.push("", "🌟 _የመጀመሪያው አሸናፊ ለመሆን አሁን ይጫወቱ!_");
    }

    header.push(
      "",
      "━━━━━━━━━━━━━━━━━━",
      "",
      "📌 **አስፈላጊ መረጃ**",
      "• የዕጣ ህጎችን ያንብቡ።",
      "• የክፍያ እና የሽልማት ሁኔታዎችን ያረጋግጡ።",
      "• የዕጣ ውጤቶች በግልጽነት ይታወቃሉ።",
      "• የዕድሜና የህግ መስፈርቶች ይከበራሉ።",
      "",
      "☕️ **ለቡና – ግልጽነት፣ እምነት እና ደስታ!**"
    );

    const keyboard = [];
    if (user && featuredDraw) {
      keyboard.push([
        { text: `🎯 ቁጥር ይምረጡ (#${featuredDraw.minNumber}–#${featuredDraw.maxNumber})`, callback_data: `pick_draw:${featuredDraw._id}` },
        { text: `⚡ በዘፈቀደ ምረጥ (${featuredDraw.ticketPrice} ብር)`, callback_data: `quick_draw:${featuredDraw._id}` },
      ]);
    }

    if (user) {
      keyboard.push([
        { text: "🎰 ሁሉም መደቦች", callback_data: "user_draws" },
        { text: "🎟️ የእኔ ቲኬቶች", callback_data: "user_my_tickets" },
      ]);
      keyboard.push([
        { text: "📸 የኪስ ቦርሳ መሙያ", callback_data: "user_submit_deposit" },
        { text: "💸 ገንዘብ ማውጣት", callback_data: "user_withdraw" },
      ]);
      keyboard.push([
        { text: "💰 የኪስ ቦርሳ እና ታሪክ", callback_data: "user_wallet" },
        { text: "🔓 አካውንት አላቅቅ", callback_data: "user_unlink" },
      ]);
    } else {
      keyboard.push([
        { text: "🔗 አካውንት ማገናኛ", callback_data: "user_link" },
      ]);
      keyboard.push([
        { text: "🎰 ንቁ መደቦች", callback_data: "user_draws" },
        { text: "🏆 አሸናፊዎች", callback_data: "user_winners" },
      ]);
    }

    if (this.isAdmin(telegramId)) {
      keyboard.push([{ text: "🌐 ድረ-ገጹን ክፈት (Website)", url: CONFIG.WEBSITE_URL }]);
      keyboard.push([
        { text: "🛡️ Admin Panel", callback_data: "admin_panel" },
        { text: "🧹 Clean History", callback_data: "clean_history" },
      ]);
    } else {
      keyboard.push([
        { text: "🌐 ድረ-ገጹን ክፈት (Website)", url: CONFIG.WEBSITE_URL },
        { text: "🧹 Clean History", callback_data: "clean_history" },
      ]);
    }

    return this._sendBannerOrText(chatId, header.join("\n"), { inline_keyboard: keyboard });
  }

  async _getActorAdminUser(telegramId) {
    const link = await TelegramLink.findOne({ telegramId: String(telegramId) });
    if (link?.userId) return link.userId;
    const adminUser = await User.findOne({ role: "admin" }).sort({ createdAt: 1 });
    return adminUser?._id || new mongoose.Types.ObjectId();
  }

  async _saveTelegramPhoto(fileId) {
    return { fileId, screenshotUrl: `telegram-file:${fileId}` };
  }

  async _broadcastWinnerAnnouncement(draw, winnerUser, winningTicket) {
    const caption = [
      "🎉🏆 *እንኳን ደስ አለዎት! አዲስ አሸናፊ ተገኝቷል!* 🏆🎉",
      "",
      `👤 አሸናፊ፡ *${escapeMarkdown(winnerUser.fullName)}*`,
      `📱 ስልክ ቁጥር፡ *${escapeMarkdown(winnerUser.phone || "-")}*`,
      `🎰 የዕድል መደብ፡ *${escapeMarkdown(draw.title)}*`,
      `⭐ የወጣው ዕድለኛ ቁጥር፡ *#${draw.winningNumber}*`,
      `💰 ያሸነፉት ሽልማት፡ *${draw.prizeAmount} ብር*`,
      `🎟️ የቲኬት መለያ፡ \`${escapeMarkdown(winningTicket?.ticketCode || "-")}\``,
      "",
      "ለቡና — በ 2 ብር ብቻ ተጫውተው ይሸንፉ! ☕🎰",
    ].join("\n");

    const targets = new Set();
    if (CONFIG.ADMIN_CHANNEL_ID) targets.add(CONFIG.ADMIN_CHANNEL_ID);
    if (CONFIG.TARGET_CHANNELS) {
      CONFIG.TARGET_CHANNELS.forEach((ch) => targets.add(ch));
    }
    for (const adminId of CONFIG.ADMINS) targets.add(adminId);

    for (const target of targets) {
      try {
        if (fs.existsSync(BANNER_PATH)) {
          await this.bot.sendPhoto(target, BANNER_PATH, { caption, parse_mode: "Markdown" });
        } else {
          await this.bot.sendMessage(target, caption, { parse_mode: "Markdown" });
        }
      } catch (err) {
        Logger.warn("WINNER_ANNOUNCE", `Could not send winner photo to ${target}: ${err.message}`);
      }
    }

    const userLink = await TelegramLink.findOne({ userId: winnerUser._id });
    if (userLink) {
      try {
        if (fs.existsSync(BANNER_PATH)) {
          await this.bot.sendPhoto(userLink.telegramId, BANNER_PATH, {
            caption: `🎉 *እንኳን ደስ አለዎት!* እርስዎ በዕጣ *${escapeMarkdown(draw.title)}* በቁጥር *#${draw.winningNumber}* የ *${draw.prizeAmount} ብር* ሽልማት አሸንፈዋል! 💰🏆`,
            parse_mode: "Markdown",
          });
        }
      } catch {}
    }
  }

  async _broadcastDepositToReviewers(deposit, user, photoSource, note = "") {
    const caption = [
      "📸 ያልተረጋገጠ የክፍያ ምስል",
      `👤 ተጠቃሚ፡ ${user.fullName}`,
      `📱 ስልክ፡ ${user.phone || "-"}`,
      `💵 መጠን፡ ${deposit.amount} ብር`,
      `💳 የክፍያ ዘዴ፡ ${deposit.paymentMethod}`,
      `🔖 የግብይት መለያ፡ ${deposit.transactionRef}`,
      `🆔 የክፍያ ID: ${deposit._id}`,
      note ? `📝 ማስታወሻ: ${note}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const keyboard = {
      inline_keyboard: [
        [
          { text: "✅ አጽድቅ (Approve)", callback_data: `approve_dep:${deposit._id}` },
          { text: "❌ አልቀበልም (Reject)", callback_data: `reject_dep:${deposit._id}` },
        ],
      ],
    };

    const targets = new Set();
    if (CONFIG.ADMIN_CHANNEL_ID) {
      CONFIG.ADMIN_CHANNEL_ID.split(",").forEach((id) => targets.add(id.trim()));
    }
    for (const adminId of CONFIG.ADMINS) targets.add(adminId);

    for (const target of targets) {
      try {
        await this.bot.sendPhoto(target, photoSource, {
          caption,
          reply_markup: keyboard,
        });
      } catch (err) {
        Logger.warn("NOTIFY", `Could not send deposit screenshot to admin target ${target}: ${err.message}`);
      }
    }
  }

  // ── Handlers Registration ─────────────────────────────────────────────────
  _registerHandlers() {
    this.bot.onText(/^\/start/, async (msg) => {
      this.adminState.delete(msg.chat.id);
      this.userState.delete(msg.chat.id);
      await this.sendStartMenu(msg.chat.id, msg.from.id);
    });

    this.bot.onText(/^\/menu/, async (msg) => {
      await this.sendStartMenu(msg.chat.id, msg.from.id);
    });

    this.bot.onText(/^\/play/, async (msg) => {
      await this.sendStartMenu(msg.chat.id, msg.from.id, true);
    });

    this.bot.onText(/^\/tickets/, async (msg) => {
      await this._showMyTickets(msg.chat.id, String(msg.from.id));
    });

    this.bot.onText(/^\/wallet/, async (msg) => {
      const link = await TelegramLink.findOne({ telegramId: String(msg.from.id) }).populate("userId");
      if (!link?.userId) return this.sendStartMenu(msg.chat.id, msg.from.id, true);
      const deposits = await Deposit.find({ userId: link.userId._id }).sort({ createdAt: -1 }).limit(5);
      const lines = deposits.length
        ? deposits.map((d) => `• ${d.amount} ETB (${d.paymentMethod}) — *${d.status}*`).join("\n")
        : "_No deposits yet._";
      return this.bot.sendMessage(
        msg.chat.id,
        `💰 *Wallet Balance:* ${link.userId.walletBalance} ETB\n\n*Recent Deposits:*\n${lines}`,
        { parse_mode: "Markdown", reply_markup: this.menus.userLinked }
      );
    });

    this.bot.onText(/^\/winners/, async (msg) => {
      await this._showWinners(msg.chat.id);
    });

    this.bot.onText(/^\/rules/, async (msg) => {
      await this._showRules(msg.chat.id);
    });

    this.bot.onText(/^\/reset/, async (msg) => {
      const link = await TelegramLink.findOne({ telegramId: String(msg.from.id) }).populate("userId");
      if (!link?.userId) {
        return this.bot.sendMessage(msg.chat.id, "🔗 እባክዎ መጀመሪያ አካውንትዎን ያገናኙ (/start)።");
      }
      this.userState.set(msg.chat.id, { action: "reset_password", userId: link.userId._id });
      return this.bot.sendMessage(msg.chat.id, "🔑 አዲሱን የሚስጥር ቁጥር (Password) ያስገቡ (ቢያንስ 6 ፊደላት)፡");
    });

    this.bot.onText(/^\/clear/, async (msg) => {
      await this._cleanHistory(msg.chat.id, msg.message_id, msg.from.id);
    });

    this.bot.on("callback_query", async (query) => {
      try {
        await this._handleCallback(query);
      } catch (err) {
        Logger.error("CALLBACK", "Error handling callback query", err);
        await this.bot
          .answerCallbackQuery(query.id, { text: "Something went wrong.", show_alert: true })
          .catch(() => {});
      }
    });

    this.bot.on("photo", async (msg) => {
      try {
        await this._handlePhoto(msg);
      } catch (err) {
        Logger.error("PHOTO", "Error handling photo", err);
        await this.bot.sendMessage(msg.chat.id, "❌ Failed to process screenshot. Please try again.");
      }
    });

    this.bot.on("message", async (msg) => {
      if (!msg.text || msg.text.startsWith("/")) return;
      try {
        await this._handleText(msg);
      } catch (err) {
        Logger.error("TEXT", "Error handling text message", err);
        await this.bot.sendMessage(msg.chat.id, "❌ Error processing your message.");
      }
    });

    this.bot.on("polling_error", (err) => {
      Logger.warn("POLLING", err.message);
    });
  }

  // ── Callback Query Router ─────────────────────────────────────────────────
  async _handleCallback(query) {
    const { data, message, from } = query;
    const chatId = message.chat.id;
    const telegramId = String(from.id);

    await this.bot.answerCallbackQuery(query.id).catch(() => {});

    if (data === "check_membership") {
      const isMember = await this.checkMembership(telegramId);
      if (isMember) {
        return this.sendStartMenu(chatId, from.id);
      } else {
        return this.bot.sendMessage(chatId, "⚠️ እባክዎ መጀመሪያ ሁለቱንም ቻናሎች (@liddonotes እና @TheDevOffice) ይቀላቀሉ!").catch(() => {});
      }
    }

    // Enforce channel membership on all user menu interactions
    if (data.startsWith("user_") || data.startsWith("pick_draw:") || data.startsWith("quick_draw:") || data.startsWith("buy_num:")) {
      const isMember = await this.checkMembership(telegramId);
      if (!isMember) {
        return this.sendMembershipPrompt(chatId);
      }
    }

    // ── Admin Deposit Approve / Reject (works in DM or @tibeb_pre_engineering) ──
    if (data.startsWith("approve_dep:") || data.startsWith("reject_dep:")) {
      if (!this.isAdmin(telegramId)) {
        return this.bot.sendMessage(chatId, "⛔ Only configured admins can approve or reject deposits.");
      }
      const isApprove = data.startsWith("approve_dep:");
      const depositId = data.split(":")[1];
      return this._processDepositDecision(chatId, message, from, depositId, isApprove);
    }

    // ── Admin Withdrawal Pay / Reject ──
    if (data.startsWith("pay_wd:") || data.startsWith("reject_wd:")) {
      if (!this.isAdmin(telegramId)) return;
      const isPay = data.startsWith("pay_wd:");
      const wdId = data.split(":")[1];
      return this._processWithdrawalDecision(chatId, message, from, wdId, isPay);
    }

    // ── Admin Menu Actions ──
    if (data.startsWith("admin_")) {
      if (!this.isAdmin(telegramId)) {
        return this.bot.sendMessage(chatId, "⛔ Admin access required.");
      }
      if (data === "admin_pending_deposits") return this._showPendingDeposits(chatId);
      if (data === "admin_pending_withdrawals") return this._showPendingWithdrawals(chatId);
      if (data === "admin_stats") return this._showStats(chatId);
      if (data === "admin_draws") return this._showDraws(chatId);
      if (data === "admin_search_user") {
        this.adminState.set(chatId, { action: "search_user" });
        return this.bot.sendMessage(chatId, "🔍 Enter user *email*, *phone*, or *name* to search:", {
          parse_mode: "Markdown",
        });
      }
    }

    // ── User Menu Actions ──
    if (data === "cancel_flow") {
      this.adminState.delete(chatId);
      this.userState.delete(chatId);
      return this.sendStartMenu(chatId, from.id, false, true);
    }

    if (data === "clean_history") {
      return this._cleanHistory(chatId, message.message_id, from.id);
    }

    if (data === "admin_panel" && this.isAdmin(telegramId)) {
      return this.sendStartMenu(chatId, from.id, false);
    }

    if (data === "user_mode") {
      return this.sendStartMenu(chatId, from.id, true);
    }

    if (data === "user_winners") {
      return this._showWinners(chatId);
    }

    if (data === "user_link") {
      this.userState.set(chatId, { action: "link_phone" });
      return this.bot.sendMessage(chatId, "📱 ለቡና ድረ-ገጽ (lebuna.vercel.app) ላይ የተመዘገቡበትን *ስልክ ቁጥር* ያስገቡ፡", {
        parse_mode: "Markdown",
      });
    }

    if (data === "user_unlink") {
      await TelegramLink.deleteOne({ telegramId });
      return this.bot.sendMessage(chatId, "🔓 የለቡና አካውንትዎ ተላቆአል።", {
        reply_markup: this.menus.userUnlinked,
      });
    }

    if (data === "user_reset_pass") {
      const link = await TelegramLink.findOne({ telegramId }).populate("userId");
      if (!link?.userId) return this.sendStartMenu(chatId, from.id);
      this.userState.set(chatId, { action: "reset_password", userId: link.userId._id });
      return this.bot.sendMessage(chatId, "🔑 አዲሱን የሚስጥር ቁጥር (Password) ያስገቡ (ቢያንስ 6 ፊደላት)፡");
    }

    if (data === "user_wallet") {
      const link = await TelegramLink.findOne({ telegramId }).populate("userId");
      if (!link?.userId) return this.sendStartMenu(chatId, from.id);
      const deposits = await Deposit.find({ userId: link.userId._id }).sort({ createdAt: -1 }).limit(5);
      const lines = deposits.length
        ? deposits.map((d) => `• ${d.amount} ብር (${d.paymentMethod}) — *${d.status}*`).join("\n")
        : "_እስካሁን የገባ ገንዘብ የለም።_";
      return this.bot.sendMessage(
        chatId,
        `💰 *የኪስ ቦርሳ ቀሪ ሂሳብ:* ${link.userId.walletBalance} ብር\n\n*የቅርብ ጊዜ ገቢዎች:*\n${lines}`,
        { parse_mode: "Markdown", reply_markup: this.menus.userLinked }
      );
    }

    if (data === "user_withdraw") {
      const link = await TelegramLink.findOne({ telegramId }).populate("userId");
      if (!link?.userId) return this.sendStartMenu(chatId, from.id);
      if (link.userId.walletBalance < 10) {
        return this.bot.sendMessage(chatId, `⚠️ ለማውጣት ቢያንስ 10 ብር ሊኖርዎት ይገባል። (አሁን ያለዎት: ${link.userId.walletBalance} ብር)`);
      }
      this.userState.set(chatId, { action: "withdraw_amount", userId: link.userId._id });
      return this.bot.sendMessage(chatId, `💵 ለማውጣት የሚፈልጉትን መጠን በብር ያስገቡ (ቢያንስ 10 ብር፣ ቀሪ ሂሳብ: ${link.userId.walletBalance} ብር)፡`);
    }

    if (data.startsWith("withdraw_method:")) {
      const state = this.userState.get(chatId);
      if (!state || state.action !== "withdraw_method") return;
      state.payoutMethod = data.split(":")[1];
      state.action = "withdraw_account";
      this.userState.set(chatId, state);

      const exampleHint = state.payoutMethod === "TELEBIRR" ? "0964XXXXXX" : "100024XXXXXX";
      const methodTitle = state.payoutMethod === "TELEBIRR" ? "የቴሌብር ስልክ ቁጥር" : "የንግድ ባንክ (CBE) አካውንት ቁጥር";

      return this.bot.sendMessage(chatId, `📱 ${methodTitle}ዎን ያስገቡ (ለምሳሌ *${exampleHint}*)፡`, {
        parse_mode: "Markdown",
      });
    }

    if (data === "user_draws") {
      return this._showDraws(chatId, true, telegramId);
    }

    if (data === "user_my_tickets") {
      return this._showMyTickets(chatId, telegramId);
    }

    if (data.startsWith("pick_draw:") || data.startsWith("quick_draw:") || data.startsWith("grid_page:")) {
      const parts = data.split(":");
      const actionType = parts[0];
      const drawId = parts[1];
      const link = await TelegramLink.findOne({ telegramId }).populate("userId");
      if (!link?.userId) {
        return this.bot.sendMessage(chatId, "🔗 በዕድል ውድድሮች ለመሳተፍ እባክዎ መጀመሪያ የለቡና አካውንትዎን ያገናኙ።", {
          reply_markup: this.menus.userUnlinked,
        });
      }
      if (actionType === "quick_draw") {
        return this._quickPickTicket(chatId, link.userId, drawId);
      }
      if (actionType === "grid_page") {
        const page = Number(parts[2]) || 0;
        return this._sendNumberGrid(chatId, drawId, page, message.message_id);
      }
      this.userState.set(chatId, { action: "buy_ticket_number", drawId, userId: link.userId._id });
      return this._sendNumberGrid(chatId, drawId, 0);
    }

    if (data.startsWith("taken_num:")) {
      const num = data.split(":")[1];
      return this.bot.sendMessage(chatId, `⚠️ ቁጥር *#${num}* አስቀድሞ ተይዟል። እባክዎ ሌላ ክፍት ቁጥር ይምረጡ።`, {
        parse_mode: "Markdown",
      });
    }

    if (data.startsWith("buy_num:")) {
      const [, drawId, numStr] = data.split(":");
      const link = await TelegramLink.findOne({ telegramId }).populate("userId");
      if (!link?.userId) {
        return this.bot.sendMessage(chatId, "🔗 እባክዎ መጀመሪያ የለቡና አካውንትዎን ያገናኙ።", {
          reply_markup: this.menus.userUnlinked,
        });
      }
      this.userState.delete(chatId);
      return this._buyTicket(chatId, link.userId, drawId, Number(numStr));
    }

    if (data === "user_submit_deposit") {
      const link = await TelegramLink.findOne({ telegramId }).populate("userId");
      if (!link?.userId) return this.sendStartMenu(chatId, from.id);
      this.userState.set(chatId, { action: "deposit_photo" });
      return this.bot.sendMessage(
        chatId,
        `📸 *የክፍያ ቅጽበታዊ ገጽ እይታ (Screenshot) ይላኩ*\n\nገንዘቡን ያስተላልፉ፡\n• ቴሌብር (Telebirr): \`${CONFIG.TELEBIRR_ACCOUNT}\`\n• የባንክ ሂሳብ (CBE Bank): \`${CONFIG.CBE_BANK_ACCOUNT}\`\n\nአሁን የክፍያውን ቅጽበታዊ ገጽ እይታ (Screenshot) ፎቶ እዚህ ይላኩ፡`,
        { parse_mode: "Markdown" }
      );
    }

    if (data === "user_quick_screenshot") {
      this.userState.set(chatId, { action: "quick_screenshot" });
      return this.bot.sendMessage(
        chatId,
        `📸 Send your screenshot photo now and it will be forwarded to ${CONFIG.TARGET_CHANNEL_ID}.`
      );
    }

    if (data.startsWith("pay_method:")) {
      const state = this.userState.get(chatId);
      if (!state || state.action !== "deposit_method") return;
      state.paymentMethod = data.split(":")[1];
      state.action = "deposit_ref";
      this.userState.set(chatId, state);
      return this.bot.sendMessage(chatId, "🔖 Enter your *Transaction Reference* (e.g., `TXN123456`):", {
        parse_mode: "Markdown",
      });
    }
  }

  // ── Photo Handler ─────────────────────────────────────────────────────────
  async _handlePhoto(msg) {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    const photo = msg.photo[msg.photo.length - 1]; // highest resolution
    const state = this.userState.get(chatId);

    // Quick unlinked screenshot forward to @tibeb_pre_engineering + admins
    if (state?.action === "quick_screenshot") {
      this.userState.delete(chatId);
      const sender = msg.from.username ? `@${msg.from.username}` : msg.from.first_name || telegramId;
      const caption = `📸 *Screenshot Submitted*\n👤 From: ${sender} (ID: \`${telegramId}\`)${msg.caption ? `\n📝 ${msg.caption}` : ""}`;
      await this._forwardRawPhoto(photo.file_id, caption);
      return this.bot.sendMessage(chatId, `✅ Screenshot sent to ${CONFIG.TARGET_CHANNEL_ID}!`);
    }

    const link = await TelegramLink.findOne({ telegramId }).populate("userId");
    if (!link?.userId) {
      // Even if unlinked, forward to channel if they sent a photo directly, and invite them to link
      const sender = msg.from.username ? `@${msg.from.username}` : msg.from.first_name || telegramId;
      const caption = `📸 *Screenshot Submitted (Unlinked)*\n👤 From: ${sender} (ID: \`${telegramId}\`)${msg.caption ? `\n📝 ${msg.caption}` : ""}`;
      await this._forwardRawPhoto(photo.file_id, caption);
      return this.bot.sendMessage(
        chatId,
        `✅ Screenshot forwarded to ${CONFIG.TARGET_CHANNEL_ID}.\n\n💡 Tip: Link your ለቡና (Lebuna) account to have deposits credited automatically!`,
        { reply_markup: this.menus.userUnlinked }
      );
    }

    // Linked user: start or continue deposit flow
    this.userState.set(chatId, {
      action: "deposit_amount",
      fileId: photo.file_id,
      userId: link.userId._id,
    });
    return this.bot.sendMessage(chatId, "💵 Screenshot received! Enter the *deposit amount in ETB* (min 2):");
  }

  async _forwardRawPhoto(fileId, caption) {
    const targets = new Set();
    if (CONFIG.TARGET_CHANNEL_ID) targets.add(CONFIG.TARGET_CHANNEL_ID);
    for (const adminId of CONFIG.ADMINS) targets.add(adminId);

    for (const target of targets) {
      try {
        await this.bot.sendPhoto(target, fileId, { caption, parse_mode: "Markdown" });
      } catch (err) {
        Logger.warn("FORWARD", `Failed sending photo to ${target}: ${err.message}`);
      }
    }
  }

  // ── Text Input Handler ────────────────────────────────────────────────────
  async _handleText(msg) {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    const text = msg.text.trim();

    // Admin state
    const aState = this.adminState.get(chatId);
    if (aState?.action === "search_user" && this.isAdmin(telegramId)) {
      this.adminState.delete(chatId);
      const regex = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const users = await User.find({
        $or: [{ phone: regex }, { fullName: regex }],
      }).limit(5);

      if (!users.length) {
        return this.bot.sendMessage(chatId, "🔍 No matching users found.", {
          reply_markup: this.menus.adminMain,
        });
      }
      const lines = users
        .map(
          (u) =>
            `👤 *${u.fullName}*\n📱 ${u.phone}\n💰 Wallet: *${u.walletBalance} ETB* | Status: ${u.status}`
        )
        .join("\n\n");
      return this.bot.sendMessage(chatId, lines, {
        parse_mode: "Markdown",
        reply_markup: this.menus.adminMain,
      });
    }

    // User state
    const uState = this.userState.get(chatId);
    if (!uState) return;

    if (uState.action === "register_fullname") {
      uState.reg = { fullName: text };
      uState.action = "register_phone";
      this.userState.set(chatId, uState);
      return this.bot.sendMessage(chatId, "📱 ስልክ ቁጥርዎን ያስገቡ (ለምሳሌ 0911223344)፡", { parse_mode: "Markdown" });
    }

    if (uState.action === "register_phone") {
      const cleanPhone = text.trim().replace(/\s+/g, "");
      if (!/^\+?\d{9,13}$/.test(cleanPhone)) {
        return this.bot.sendMessage(chatId, "❌ እባክዎ ትክክለኛ ስልክ ቁጥር ብቻ ያስገቡ (ቁጥሮች ብቻ)።");
      }
      uState.reg.phone = cleanPhone;
      uState.action = "register_password";
      this.userState.set(chatId, uState);
      return this.bot.sendMessage(chatId, "🔒 የሚስጥር ቁጥር (Password) ያስገቡ (ቢያንስ 6 ፊደላት)፡", { parse_mode: "Markdown" });
    }

    if (uState.action === "register_password") {
      if (text.length < 6) {
        return this.bot.sendMessage(chatId, "❌ የሚስጥር ቁጥሩ ቢያንስ 6 ፊደላት መሆን አለበት። እንደገና ያስገቡ፡");
      }
      const passwordHash = await bcrypt.hash(text, 10);
      const newUser = await User.create({
        fullName: uState.reg.fullName,
        phone: uState.reg.phone.trim(),
        passwordHash,
        role: "user",
        walletBalance: 0
      });

      await TelegramLink.findOneAndUpdate(
        { telegramId },
        { telegramId, telegramUsername: msg.from.username || "", userId: newUser._id },
        { upsert: true, new: true }
      );

      this.userState.delete(chatId);
      await this.bot.sendMessage(chatId, "✅ ምዝገባዎ ተሳክቷል! አሁን የቴሌግራም ቻናሎቻችንን እንፈትሻለን...");
      return this.sendStartMenu(chatId, telegramId);
    }

    if (uState.action === "link_phone") {
      const cleanPhone = text.trim().replace(/\s+/g, "");
      const user = await User.findOne({ phone: cleanPhone });
      if (!user) {
        return this.bot.sendMessage(chatId, "❌ በዚህ ስልክ ቁጥር የተመዘገበ የለቡና አካውንት አልተገኘም። እባክዎ እንደገና ይሞክሩ ወይም /start ብለው ይመዝገቡ።");
      }

      const existingLink = await TelegramLink.findOne({ userId: user._id });
      if (existingLink && String(existingLink.telegramId) !== String(telegramId)) {
        return this.bot.sendMessage(
          chatId,
          "⚠️ ይህ ስልክ ቁጥር አስቀድሞ ከሌላ የቴሌግራም አካውንት ጋር ተገናኝቷል! እባክዎ የእርስዎን ትክክለኛ ስልክ ቁጥር ያስገቡ።"
        );
      }
      await TelegramLink.findOneAndUpdate(
        { telegramId },
        { telegramId, telegramUsername: msg.from.username || "", userId: user._id },
        { upsert: true, new: true }
      );
      this.userState.delete(chatId);
      return this.bot.sendMessage(
        chatId,
        `✅ አካውንትዎ ተሳክቶ ተገናኝቷል! 👤 *${escapeMarkdown(user.fullName)}* (${user.phone})\n💰 የኪስ ቦርሳ ቀሪ ሂሳብ፡ *${user.walletBalance} ብር*`,
        { parse_mode: "Markdown", reply_markup: this.menus.userLinked }
      );
    }

    if (uState.action === "reset_password") {
      if (text.length < 6) {
        return this.bot.sendMessage(chatId, "❌ የሚስጥር ቁጥሩ ቢያንስ 6 ፊደላት መሆን አለበት። እንደገና ያስገቡ፡");
      }
      const passwordHash = await bcrypt.hash(text, 10);
      await User.findByIdAndUpdate(uState.userId, { passwordHash });
      this.userState.delete(chatId);
      return this.bot.sendMessage(
        chatId,
        "✅ የሚስጥር ቁጥርዎ (Password) በተሳካ ሁኔታ ተቀይሯል! አሁን በአዲሱ የሚስጥር ቁጥርዎ መግባት ይችላሉ።",
        { reply_markup: this.menus.userLinked }
      );
    }

    if (uState.action === "deposit_amount") {
      const amount = Number(text);
      if (!Number.isFinite(amount) || amount < 2 || amount > 100000) {
        return this.bot.sendMessage(chatId, "❌ Please enter a valid amount between 2 and 100,000 ETB.");
      }
      uState.amount = amount;
      uState.action = "deposit_method";
      this.userState.set(chatId, uState);
      return this.bot.sendMessage(chatId, "💳 Select the *payment method*:", {
        parse_mode: "Markdown",
        reply_markup: this.menus.paymentMethods,
      });
    }

    if (uState.action === "withdraw_amount") {
      const amount = Number(text);
      const user = await User.findById(uState.userId);
      if (!Number.isFinite(amount) || amount < 10 || amount > user.walletBalance) {
        return this.bot.sendMessage(chatId, `❌ ትክክለኛ መጠን ያስገቡ (ቢያንስ 10 ብር፣ ከፍተኛ: ${user.walletBalance} ብር)።`);
      }
      uState.amount = amount;
      uState.action = "withdraw_method";
      this.userState.set(chatId, uState);
      return this.bot.sendMessage(chatId, "💳 የክፍያ መቀበያ ዘዴ ይምረጡ፡", {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "ቴሌብር (Telebirr)", callback_data: "withdraw_method:TELEBIRR" },
              { text: "ንግድ ባንክ (CBE Bank)", callback_data: "withdraw_method:CBE_BANK" },
            ],
            [{ text: "❌ ሰርዝ (Cancel)", callback_data: "cancel_flow" }],
          ],
        },
      });
    }

    if (uState.action === "withdraw_account") {
      const cleanAcc = text.trim().replace(/\s+/g, "");
      if (!/^\d{9,16}$/.test(cleanAcc)) {
        return this.bot.sendMessage(chatId, "❌ እባክዎ ትክክለኛ ስልክ ቁጥር ወይም የባንክ አካውንት ቁጥር ብቻ ያስገቡ (ቁጥሮች ብቻ፣ ፊደላት አይፈቀዱም!)።");
      }
      const amount = uState.amount;
      const payoutMethod = uState.payoutMethod;
      const userId = uState.userId;
      this.userState.delete(chatId);

      const updatedUser = await User.findOneAndUpdate(
        { _id: userId, walletBalance: { $gte: amount } },
        { $inc: { walletBalance: -amount } },
        { new: true }
      );

      if (!updatedUser) {
        return this.bot.sendMessage(chatId, "❌ የኪስ ቦርሳ ቀሪ ሂሳብዎ በቂ አይደለም።");
      }

      const withdrawal = await Withdrawal.create({
        userId,
        amount,
        payoutMethod,
        accountInfo: text,
        status: "PENDING",
      });

      const user = await User.findById(userId);
      const isMatched = String(withdrawal.accountInfo).replace(/\D/g, "") === String(user.phone).replace(/\D/g, "");
      const matchBadge = isMatched ? "✅ ስልክ ቁጥሩ ይጣጣማል (Auto-Matched)" : "⚠️ የተለየ ስልክ ቁጥር (Different Account)";

      const caption = [
        "💸 *አዲስ የገንዘብ ማውጣት ጥያቄ (Withdrawal)*",
        `👤 ተጠቃሚ፡ *${escapeMarkdown(user.fullName)}*`,
        `📱 የተመዘገበ ስልክ፡ *${escapeMarkdown(user.phone)}*`,
        `💵 መጠን፡ *${escapeMarkdown(withdrawal.amount)} ብር*`,
        `💳 ዘዴ፡ ${escapeMarkdown(withdrawal.payoutMethod)}`,
        `🏦 የማውጫ አካውንት፡ \`${escapeMarkdown(withdrawal.accountInfo)}\``,
        `🔍 የማጣሪያ ሁኔታ፡ *${matchBadge}*`,
        `🆔 ማውጫ ID: \`${escapeMarkdown(withdrawal._id)}\``,
      ].join("\n");

      const keyboard = {
        inline_keyboard: [
          [
            { text: "✅ ክፈል (Pay)", callback_data: `pay_wd:${withdrawal._id}` },
            { text: "❌ ውድቅ አድርግ (Reject)", callback_data: `reject_wd:${withdrawal._id}` },
          ],
        ],
      };

      const targets = new Set();
      if (CONFIG.ADMIN_CHANNEL_ID) {
        CONFIG.ADMIN_CHANNEL_ID.split(",").forEach((id) => targets.add(id.trim()));
      }
      for (const adminId of CONFIG.ADMINS) targets.add(adminId);

      for (const target of targets) {
        await this.bot.sendMessage(target, caption, { parse_mode: "Markdown", reply_markup: keyboard }).catch(() => {});
      }

      return this.bot.sendMessage(
        chatId,
        `✅ *የገንዘብ ማውጣት ጥያቄዎ ተልኳል!*\n💵 መጠን፡ ${withdrawal.amount} ብር\n💳 ዘዴ፡ ${escapeMarkdown(withdrawal.payoutMethod)}\n\nአስተዳዳሪው ክፍያውን ሲፈጽም በቴሌግራም እናሳውቅዎታለን።`,
        { parse_mode: "Markdown", reply_markup: this.menus.userLinked }
      );
    }

    if (uState.action === "buy_ticket_number") {
      const selectedNumber = Number(text);
      if (!Number.isInteger(selectedNumber)) {
        return this.bot.sendMessage(chatId, "❌ Please enter a valid whole number.");
      }
      this.userState.delete(chatId);
      const user = await User.findById(uState.userId);
      return this._buyTicket(chatId, user, uState.drawId, selectedNumber);
    }

    if (uState.action === "deposit_ref") {
      if (text.length < 3 || text.length > 100) {
        return this.bot.sendMessage(chatId, "❌ Transaction reference must be 3–100 characters.");
      }
      const existing = await Deposit.findOne({ transactionRef: text });
      if (existing) {
        return this.bot.sendMessage(chatId, "⚠️ That transaction reference has already been submitted. Enter a different one:");
      }

      this.userState.delete(chatId);
      await this.bot.sendMessage(chatId, "⏳ Saving screenshot and notifying admins...");

      const { fullPath, screenshotUrl } = await this._saveTelegramPhoto(uState.fileId);
      const user = await User.findById(uState.userId);
      const deposit = await Deposit.create({
        userId: user._id,
        amount: uState.amount,
        paymentMethod: uState.paymentMethod,
        transactionRef: text,
        screenshotUrl,
        status: "PENDING",
      });

      await this._broadcastDepositToReviewers(deposit, user, fullPath, "Submitted via Telegram Bot");
      return this.bot.sendMessage(
        chatId,
        `✅ *Deposit Submitted!*\n💵 Amount: ${deposit.amount} ETB\n🔖 Ref: \`${deposit.transactionRef}\`\n\nAdmins will review your screenshot shortly.`,
        { parse_mode: "Markdown", reply_markup: this.menus.userLinked }
      );
    }
  }

  async _showPendingDeposits(chatId) {
    const pending = await Deposit.find({ status: "PENDING" })
      .populate("userId", "fullName phone")
      .sort({ createdAt: 1 })
      .limit(10);

    if (!pending.length) {
      return this.bot.sendMessage(chatId, "✅ አሁን ምንም ያልተረጋገጠ ክፍያ የለም።", {
        reply_markup: this.menus.adminMain,
      });
    }

    for (const dep of pending) {
      const user = dep.userId || { fullName: "ያልታወቀ", phone: "-" };
      const caption = [
        "📸 ያልተረጋገጠ ክፍያ",
        `👤 ተጠቃሚ፡ ${user.fullName}`,
        `📱 ስልክ: ${user.phone}`,
        `💵 መጠን: ${dep.amount} ብር በ ${dep.paymentMethod}`,
        `🔖 መለያ: ${dep.transactionRef}`,
        `🆔 ID: ${dep._id}`,
      ].join("\n");

      const keyboard = {
        inline_keyboard: [
          [
            { text: "✅ አጽድቅ (Approve)", callback_data: `approve_dep:${dep._id}` },
            { text: "❌ አልቀበልም (Reject)", callback_data: `reject_dep:${dep._id}` },
          ],
        ],
      };

      const fileId = dep.screenshotUrl && dep.screenshotUrl.startsWith("telegram-file:") ? dep.screenshotUrl.replace("telegram-file:", "") : null;
      if (fileId) {
        await this.bot.sendPhoto(chatId, fileId, { caption, reply_markup: keyboard }).catch(async () => {
          await this.bot.sendMessage(chatId, caption, { reply_markup: keyboard });
        });
      } else {
        const filename = path.basename(dep.screenshotUrl || "");
        const localPath = path.join(UPLOADS_DIR, filename);
        if (filename && fs.existsSync(localPath)) {
          await this.bot.sendPhoto(chatId, localPath, { caption, reply_markup: keyboard }).catch(async () => {
            await this.bot.sendMessage(chatId, caption, { reply_markup: keyboard });
          });
        } else {
          await this.bot.sendMessage(chatId, caption, {
            reply_markup: keyboard,
          });
        }
      }
    }
  }

  async _processDepositDecision(chatId, message, from, depositId, isApprove) {
    const status = isApprove ? "APPROVED" : "REJECTED";
    const actorId = await this._getActorAdminUser(from.id);

    const deposit = await Deposit.findOneAndUpdate(
      { _id: depositId, status: "PENDING" },
      {
        $set: {
          status,
          adminNote: isApprove ? "Approved via Telegram" : "Rejected via Telegram",
          reviewedBy: actorId,
          reviewedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!deposit) {
      return this.bot.sendMessage(chatId, `⚠️ Deposit \`${depositId}\` is already processed or not found.`, {
        parse_mode: "Markdown",
      });
    }

    let updatedUser = null;
    if (isApprove) {
      updatedUser = await User.findByIdAndUpdate(
        deposit.userId,
        { $inc: { walletBalance: deposit.amount } },
        { new: true }
      );
    } else {
      updatedUser = await User.findById(deposit.userId);
    }

    await AuditEvent.create({
      actorId,
      action: isApprove ? "DEPOSIT_APPROVED" : "DEPOSIT_REJECTED",
      targetType: "Deposit",
      targetId: String(deposit._id),
      metadata: {
        amount: deposit.amount,
        transactionRef: deposit.transactionRef,
        via: "telegram",
        telegramAdminId: String(from.id),
      },
    });

    const badge = isApprove ? "✅ APPROVED" : "❌ REJECTED";
    const newCaption = `${message.caption || message.text || ""}\n\n*${badge}* by ${from.first_name}`;
    try {
      if (message.photo) {
        await this.bot.editMessageCaption(newCaption, {
          chat_id: chatId,
          message_id: message.message_id,
          parse_mode: "Markdown",
        });
      } else {
        await this.bot.editMessageText(newCaption, {
          chat_id: chatId,
          message_id: message.message_id,
          parse_mode: "Markdown",
        });
      }
    } catch {
      await this.bot.sendMessage(chatId, `${badge} deposit \`${depositId}\``, { parse_mode: "Markdown" });
    }

    // Notify linked Telegram user
    const userLink = await TelegramLink.findOne({ userId: deposit.userId });
    if (userLink) {
      const msgText = isApprove
        ? `🎉 Your deposit of *${deposit.amount} ETB* (Ref: \`${deposit.transactionRef}\`) was *APPROVED*!\n💰 New Balance: *${updatedUser?.walletBalance ?? "-"} ETB*`
        : `❌ Your deposit of *${deposit.amount} ETB* (Ref: \`${deposit.transactionRef}\`) was *REJECTED*. Please check your screenshot/reference and try again.`;
      await this.bot.sendMessage(userLink.telegramId, msgText, { parse_mode: "Markdown" }).catch(() => {});
    }
  }

  async _showPendingWithdrawals(chatId) {
    const pending = await Withdrawal.find({ status: "PENDING" })
      .populate("userId", "fullName email")
      .sort({ createdAt: 1 })
      .limit(10);

    if (!pending.length) {
      return this.bot.sendMessage(chatId, "✅ አሁን ምንም ያልተከፈለ የገንዘብ ማውጣት ጥያቄ የለም።", {
        reply_markup: this.menus.adminMain,
      });
    }

    for (const wd of pending) {
      const user = wd.userId || { fullName: "ያልታወቀ" };
      const text = [
        `💸 *የገንዘብ ማውጣት ጥያቄ*`,
        `👤 ${escapeMarkdown(user.fullName)}`,
        `💵 *${wd.amount} ብር* በ ${escapeMarkdown(wd.payoutMethod)}`,
        `🏦 አካውንት: \`${escapeMarkdown(wd.accountInfo)}\``,
        `🆔 \`${escapeMarkdown(wd._id)}\``,
      ].join("\n");

      await this.bot.sendMessage(chatId, text, {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "✅ ከፍያለሁ (Paid)", callback_data: `pay_wd:${wd._id}` },
              { text: "❌ ውድቅ አድርግ (Reject)", callback_data: `reject_wd:${wd._id}` },
            ],
          ],
        },
      });
    }
  }

  async _processWithdrawalDecision(chatId, message, from, wdId, isPay) {
    const status = isPay ? "PAID" : "REJECTED";
    const actorId = await this._getActorAdminUser(from.id);

    const wd = await Withdrawal.findOneAndUpdate(
      { _id: wdId, status: "PENDING" },
      {
        $set: {
          status,
          adminNote: isPay ? "Paid via Telegram" : "Rejected & refunded via Telegram",
          reviewedBy: actorId,
          reviewedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!wd) {
      return this.bot.sendMessage(chatId, `⚠️ Withdrawal \`${wdId}\` already processed or not found.`, {
        parse_mode: "Markdown",
      });
    }

    if (!isPay) {
      await User.findByIdAndUpdate(wd.userId, { $inc: { walletBalance: wd.amount } });
    }

    const badge = isPay ? "✅ PAID" : "❌ REJECTED (REFUNDED)";
    await this.bot.editMessageText(`${message.text}\n\n*${badge}* by ${from.first_name}`, {
      chat_id: chatId,
      message_id: message.message_id,
      parse_mode: "Markdown",
    });
  }

  async _showDraws(chatId, openOnly = false, telegramId = null) {
    const filter = openOnly ? { status: "OPEN" } : {};
    const draws = await Draw.find(filter).sort({ createdAt: -1 }).limit(10);
    if (!draws.length) {
      return this.bot.sendMessage(chatId, openOnly ? "🎰 አሁን ክፍት የሆኑ የዕድል መደቦች የሉም። እባክዎ ቆይተው ይመለሱ!" : "🎰 ምንም የዕድል መደቦች አልተገኙም።");
    }

    const link = telegramId ? await TelegramLink.findOne({ telegramId }) : null;

    for (const d of draws) {
      const bar = this._progressBar(d.ticketsSold, d.maxTickets);
      const text = [
        `☕️🎰 **${escapeMarkdown(d.title)}** 🎰☕️`,
        d.description ? `📝 _${escapeMarkdown(d.description)}_` : "",
        "",
        `🏆 **የሽልማት መጠን:** ${d.prizeAmount} ብር`,
        `🎟️ **የአንድ ቲኬት ዋጋ:** ${d.ticketPrice} ብር`,
        `🔢 **የቁጥር ወሰን:** #${d.minNumber} – #${d.maxNumber}`,
        "",
        `📊 **የቲኬት ሁኔታ:** ${bar}`,
        `🎟️ የተሸጠ፡ **${d.ticketsSold} / ${d.maxTickets}** ቲኬቶች`,
      ].filter(Boolean).join("\n");

      const reply_markup = link
        ? {
            inline_keyboard: [
              [
                { text: `🎯 ቁጥር ይምረጡ (#${d.minNumber}–#${d.maxNumber})`, callback_data: `pick_draw:${d._id}` },
                { text: `⚡ በዘፈቀደ ምረጥ (${d.ticketPrice} ብር)`, callback_data: `quick_draw:${d._id}` },
              ],
            ],
          }
        : undefined;

      if (fs.existsSync(BANNER_PATH)) {
        await this.bot.sendPhoto(chatId, BANNER_PATH, { caption: text, parse_mode: "Markdown", reply_markup });
      } else {
        await this.bot.sendMessage(chatId, text, { parse_mode: "Markdown", reply_markup });
      }
    }

    if (!link && openOnly) {
      await this.bot.sendMessage(chatId, "💡 ለመጫወት እና ቲኬት ለመቁረጥ እባክዎ መጀመሪያ አካውንትዎን ያገናኙ!", {
        reply_markup: this.menus.userUnlinked,
      });
    }
  }

  async _sendNumberGrid(chatId, drawId, page = 0, editMessageId = null) {
    const draw = await Draw.findById(drawId);
    if (!draw || draw.status !== "OPEN") {
      return this.bot.sendMessage(chatId, "⚠️ ይህ የዕድል መደብ አሁን ክፍት አይደለም።");
    }

    const takenDocs = await Ticket.find({ drawId: draw._id }).select("selectedNumber -_id");
    const takenSet = new Set(takenDocs.map((t) => t.selectedNumber));

    const pageSize = 25;
    const totalNumbers = draw.maxNumber - draw.minNumber + 1;
    const totalPages = Math.max(1, Math.ceil(totalNumbers / pageSize));
    const safePage = Math.max(0, Math.min(page, totalPages - 1));

    const startNum = draw.minNumber + safePage * pageSize;
    const endNum = Math.min(draw.maxNumber, startNum + pageSize - 1);

    const rows = [];
    let currentRow = [];
    for (let n = startNum; n <= endNum; n += 1) {
      const isTaken = takenSet.has(n);
      currentRow.push({
        text: isTaken ? `❌ ${n}` : `${n}`,
        callback_data: isTaken ? `taken_num:${n}` : `buy_num:${draw._id}:${n}`,
      });
      if (currentRow.length === 5) {
        rows.push(currentRow);
        currentRow = [];
      }
    }
    if (currentRow.length > 0) rows.push(currentRow);

    const navRow = [];
    if (safePage > 0) {
      navRow.push({ text: "⬅️ ወደ ኋላ", callback_data: `grid_page:${draw._id}:${safePage - 1}` });
    }
    navRow.push({ text: `⚡ በዘፈቀደ ምረጥ`, callback_data: `quick_draw:${draw._id}` });
    if (safePage < totalPages - 1) {
      navRow.push({ text: "ቀጣይ ➡️", callback_data: `grid_page:${draw._id}:${safePage + 1}` });
    }
    rows.push(navRow);

    const text = [
      `🎯 **${escapeMarkdown(draw.title)}**`,
      `🏆 **የሽልማት መጠን:** ${draw.prizeAmount} ብር  |  💵 **የቲኬት ዋጋ:** ${draw.ticketPrice} ብር`,
      `🔢 ከ ቁጥር **#${startNum}** እስከ **#${endNum}** በማሳየት ላይ (ገጽ ${safePage + 1}/${totalPages})`,
      "",
      "ከታች ካሉት ክፍት ቁጥሮች አንዱን ይምረጡ (❌ = የተያዘ ቁጥር) ወይም ቁጥሩን በጽሁፍ ይላኩልን፡",
    ].join("\n");

    if (editMessageId) {
      return this.bot.editMessageText(text, {
        chat_id: chatId,
        message_id: editMessageId,
        parse_mode: "Markdown",
        reply_markup: { inline_keyboard: rows },
      });
    }

    return this.bot.sendMessage(chatId, text, {
      parse_mode: "Markdown",
      reply_markup: { inline_keyboard: rows },
    });
  }

  async _quickPickTicket(chatId, user, drawId) {
    const draw = await Draw.findById(drawId);
    if (!draw || draw.status !== "OPEN") {
      return this.bot.sendMessage(chatId, "⚠️ This draw is not open.");
    }
    const takenDocs = await Ticket.find({ drawId: draw._id }).select("selectedNumber -_id");
    const takenSet = new Set(takenDocs.map((t) => t.selectedNumber));
    const available = [];
    for (let n = draw.minNumber; n <= draw.maxNumber; n += 1) {
      if (!takenSet.has(n)) available.push(n);
    }
    if (!available.length) {
      return this.bot.sendMessage(chatId, "⚠️ Sorry, all numbers in this draw are sold out!");
    }
    const selectedNumber = available[crypto.randomInt(0, available.length)];
    return this._buyTicket(chatId, user, drawId, selectedNumber);
  }

  async _buyTicket(chatId, user, drawId, selectedNumber) {
    const draw = await Draw.findById(drawId);
    const now = new Date();
    if (!draw || draw.status !== "OPEN" || now < draw.opensAt || now > draw.closesAt) {
      return this.bot.sendMessage(chatId, "⚠️ ይህ የዕድል መደብ ለቲኬት ግዢ ክፍት አይደለም።");
    }
    if (selectedNumber < draw.minNumber || selectedNumber > draw.maxNumber) {
      return this.bot.sendMessage(
        chatId,
        `❌ ቁጥሩ ከ ${draw.minNumber} እስከ ${draw.maxNumber} መካከል መሆን አለበት።`
      );
    }

    const debitedUser = await User.findOneAndUpdate(
      { _id: user._id, walletBalance: { $gte: draw.ticketPrice } },
      { $inc: { walletBalance: -draw.ticketPrice } },
      { new: true }
    );
    if (!debitedUser) {
      return this.bot.sendMessage(
        chatId,
        `❌ የኪስ ቦርሳ ቀሪ ሂሳብዎ በቂ አይደለም። ቲኬት ለመግዛት *${draw.ticketPrice} ብር* ያስፈልጋል (አሁን ያለዎት: ${user.walletBalance} ብር)።\nእባክዎ የኪስ ቦርሳዎን ይሙሉ!`,
        { parse_mode: "Markdown", reply_markup: this.menus.userLinked }
      );
    }

    const reservedDraw = await Draw.findOneAndUpdate(
      {
        _id: draw._id,
        status: "OPEN",
        opensAt: { $lte: now },
        closesAt: { $gte: now },
        ticketsSold: { $lt: draw.maxTickets },
      },
      { $inc: { ticketsSold: 1 } },
      { new: true }
    );
    if (!reservedDraw) {
      await User.updateOne({ _id: user._id }, { $inc: { walletBalance: draw.ticketPrice } });
      return this.bot.sendMessage(chatId, "⚠️ የዕድል መደቡ ተዘግቷል ወይም ቲኬቱ አልቋል። ገንዘብዎ አልተቀነሰም።");
    }

    try {
      const ticketCode = `2B-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const ticket = await Ticket.create({
        drawId: draw._id,
        userId: user._id,
        selectedNumber,
        pricePaid: draw.ticketPrice,
        ticketCode,
      });
      return this.bot.sendMessage(
        chatId,
        `🎟️ *ቲኬትዎ በተሳካ ሁኔታ ተገዝቷል!*\n🎰 የዕድል መደብ፡ *${escapeMarkdown(draw.title)}*\n🔢 የተመረጠው ቁጥር፡ *#${ticket.selectedNumber}*\n🔖 የቲኬት ኮድ፡ \`${ticket.ticketCode}\`\n💰 የቀረ የኪስ ቦርሳ፡ *${debitedUser.walletBalance} ብር*`,
        { parse_mode: "Markdown", reply_markup: this.menus.userLinked }
      );
    } catch (err) {
      await Draw.updateOne({ _id: draw._id }, { $inc: { ticketsSold: -1 } });
      await User.updateOne({ _id: user._id }, { $inc: { walletBalance: draw.ticketPrice } });
      if (err?.code === 11000) {
        return this.bot.sendMessage(
          chatId,
          `⚠️ ቁጥር *#${selectedNumber}* አስቀድሞ ተይዟል! እባክዎ ሌላ ቁጥር ይምረጡ።`,
          { parse_mode: "Markdown" }
        );
      }
      throw err;
    }
  }

  async _showMyTickets(chatId, telegramId) {
    const link = await TelegramLink.findOne({ telegramId });
    if (!link?.userId) return this.sendStartMenu(chatId, telegramId);
    const tickets = await Ticket.find({ userId: link.userId })
      .populate("drawId", "title status winningNumber")
      .sort({ createdAt: -1 })
      .limit(10);

    if (!tickets.length) {
      return this.bot.sendMessage(chatId, "🎟️ You haven't bought any tickets yet.", {
        reply_markup: this.menus.userLinked,
      });
    }
    const lines = tickets
      .map((t) => {
        const title = t.drawId?.title || "Draw";
        const win = t.drawId?.winningNumber != null ? ` (Winner: #${t.drawId.winningNumber})` : "";
        return `🎟️ *${title}* — *#${t.selectedNumber}* [${t.status}]${win}\n🔖 \`${t.ticketCode}\``;
      })
      .join("\n\n");
    return this.bot.sendMessage(chatId, lines, {
      parse_mode: "Markdown",
      reply_markup: this.menus.userLinked,
    });
  }

  async _showWinners(chatId) {
    const published = await Draw.find({ status: "PUBLISHED" }).sort({ updatedAt: -1 }).limit(10);
    if (!published.length) {
      return this.bot.sendMessage(chatId, "🏆 እስካሁን የተወጣ የዕድል መደብ የለም። የመጀመሪያው አሸናፊ ለመሆን አሁን ይጫወቱ!");
    }
    const lines = await Promise.all(
      published.map(async (d) => {
        let winnerInfo = "አሸናፊ አልተገኘም";
        if (d.winningNumber != null) {
          const wt = await Ticket.findOne({ drawId: d._id, selectedNumber: d.winningNumber }).populate(
            "userId",
            "fullName phone"
          );
          if (wt?.userId?.fullName) {
            winnerInfo = `${escapeMarkdown(wt.userId.fullName)} (📱 ${escapeMarkdown(wt.userId.phone || "-")})`;
          }
        }
        return `🏆 *${escapeMarkdown(d.title)}*\n⭐ የወጣው ቁጥር፡ *#${d.winningNumber ?? "-"}*  |  👤 አሸናፊ፡ *${winnerInfo}*\n💰 የሽልማት መጠን፡ *${d.prizeAmount} ብር*`;
      })
    );
    const text = `🏆 *የለቡና (2Birr.com) የቀጥታ አሸናፊዎች ዝርዝር (Live Winners)* 🏆\n\n${lines.join("\n\n")}`;
    return this.bot.sendMessage(chatId, text, { parse_mode: "Markdown" });
  }

  async _showRules(chatId) {
    const text = [
      "📜 *ለቡና (Lebuna) — የዕጣ ህጎች እና ደንቦች* 📜",
      "",
      "1. *ተሳትፎ እና ብቁነት:*",
      "ማንኛውም ተጠቃሚ በ 2 ብር ብቻ ንቁ በሆኑ የዕጣ መደቦች ላይ መሳተፍ እና ዕድሉን መሞከር ይችላል።",
      "",
      "2. *የክፍያ ማረጋገጫ:*",
      "የገንዘብ ገቢ (Deposit) በሚደረግበት ጊዜ ትክክለኛ የክፍያ ቅጽበታዊ ገጽ እይታ (Screenshot) እና የግብይት መለያ (Transaction ID) መቅረብ አለበት። አስተዳዳሪዎች በአጭር ጊዜ ውስጥ ያረጋግጣሉ።",
      "",
      "3. *አሸናፊዎች መመረጥ:*",
      "ዕጣዎች ሲዘጉ ስርዓቱ በራስ-ሰር አሸናፊውን ቁጥር ይመርጣል፤ ውጤቱም በግልጽ ታቶ ለአሸናፊዎች ይፋ ይደረጋል።",
      "",
      "4. *ገንዘብ ማውጣት (Withdrawal):*",
      "ያሸነፉትን ወይም በኪስ ቦርሳዎ ያለውን ገንዘብ በማንኛውም ሰዓት ወደ ቴሌብር ወይም ንግድ ባንክ ማውጣት ይጠይቃሉ።",
      "",
      "5. *ህጋዊነት እና ግልጽነት:*",
      "መድረኩ 100% ግልጽነትን እና ፍትሃዊነትን ያስቀድማል።",
      "",
      "☕️ *ለቡና – ግልጽነት፣ እምነት እና ደስታ!*"
    ].join("\n");

    return this.bot.sendMessage(chatId, text, {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [{ text: "🔙 ወደ ዋናው ምናሌ ተመለስ", callback_data: "cancel_flow" }],
        ],
      },
    });
  }

  async _showStats(chatId) {
    const [totalUsers, walletAgg, pendingDeps, approvedAgg, pendingWds, openDraws] = await Promise.all([
      User.countDocuments(),
      User.aggregate([{ $group: { _id: null, total: { $sum: "$walletBalance" } } }]),
      Deposit.countDocuments({ status: "PENDING" }),
      Deposit.aggregate([
        { $match: { status: "APPROVED" } },
        { $group: { _id: null, count: { $sum: 1 }, total: { $sum: "$amount" } } },
      ]),
      Withdrawal.countDocuments({ status: "PENDING" }),
      Draw.countDocuments({ status: "OPEN" }),
    ]);

    const text = [
      "📊 *ለቡና (Lebuna) Platform Stats*",
      `👥 Total Users: *${totalUsers}*`,
      `💰 Total Wallet Balances: *${walletAgg[0]?.total || 0} ETB*`,
      `📸 Pending Deposits: *${pendingDeps}*`,
      `✅ Approved Deposits: *${approvedAgg[0]?.count || 0}* (${approvedAgg[0]?.total || 0} ETB)`,
      `💸 Pending Withdrawals: *${pendingWds}*`,
      `🎰 Open Draws: *${openDraws}*`,
    ].join("\n");

    return this.bot.sendMessage(chatId, text, {
      parse_mode: "Markdown",
      reply_markup: this.menus.adminMain,
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// BOOTSTRAP
// ─────────────────────────────────────────────────────────────────────────────
const bot = new TwoBirrBot();
bot.start().catch((err) => {
  Logger.error("BOOT", "Fatal startup error", err);
  process.exit(1);
});
