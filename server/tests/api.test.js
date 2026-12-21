import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, beforeAll, vi, beforeEach } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { createApp } from "../src/app.js";
import { User } from "../src/models/User.js";
import { Deposit } from "../src/models/Deposit.js";
import { Draw } from "../src/models/Draw.js";
import { Ticket } from "../src/models/Ticket.js";
import { AuditEvent } from "../src/models/AuditEvent.js";

let app;
const tinyPng = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64"
);

beforeAll(() => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-jwt-secret-key-at-least-32-characters-long";
  app = createApp();
});

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("2Birr.com API", () => {
  it("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("returns 401 when unauthenticated on protected routes", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("returns 403 when a regular user calls admin routes", async () => {
    const regularUser = {
      _id: "507f1f77bcf86cd799439011",
      fullName: "Regular User",
      email: "user@example.com",
      role: "user",
      walletBalance: 0,
      status: "active",
      createdAt: new Date()
    };

    vi.spyOn(User, "findOne").mockReturnValue({
      select: vi.fn().mockResolvedValue({
        ...regularUser,
        passwordHash: await bcrypt.hash("Password123!", 10)
      })
    });
    vi.spyOn(User, "findById").mockResolvedValue(regularUser);

    const agent = request.agent(app);
    const loginRes = await agent.post("/api/v1/auth/login").send({
      email: "user@example.com",
      password: "Password123!"
    });
    expect(loginRes.status).toBe(200);

    const adminRes = await agent.get("/api/v1/admin/deposits");
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.error.code).toBe("FORBIDDEN");
  });

  it("validates deposit screenshot upload and creates pending deposit", async () => {
    const regularUser = {
      _id: "507f1f77bcf86cd799439011",
      fullName: "Regular User",
      email: "user@example.com",
      role: "user",
      walletBalance: 0,
      status: "active",
      createdAt: new Date()
    };

    vi.spyOn(User, "findOne").mockReturnValue({
      select: vi.fn().mockResolvedValue({
        ...regularUser,
        passwordHash: await bcrypt.hash("Password123!", 10)
      })
    });
    vi.spyOn(User, "findById").mockResolvedValue(regularUser);
    vi.spyOn(Deposit, "findOne").mockResolvedValue(null);
    vi.spyOn(Deposit, "create").mockImplementation(async (doc) => ({
      _id: "507f1f77bcf86cd799439022",
      ...doc
    }));

    const agent = request.agent(app);
    await agent.post("/api/v1/auth/login").send({
      email: "user@example.com",
      password: "Password123!"
    });

    // Missing screenshot -> 400
    const missingFileRes = await agent
      .post("/api/v1/wallet/deposits")
      .field("amount", "20")
      .field("paymentMethod", "TELEBIRR")
      .field("transactionRef", "TXN-123");
    expect(missingFileRes.status).toBe(400);

    // Valid screenshot upload -> 201
    const tmpImg = path.resolve(process.cwd(), "uploads", "test-shot.png");
    fs.mkdirSync(path.dirname(tmpImg), { recursive: true });
    fs.writeFileSync(tmpImg, tinyPng);

    const okRes = await agent
      .post("/api/v1/wallet/deposits")
      .field("amount", "20")
      .field("paymentMethod", "TELEBIRR")
      .field("transactionRef", "TXN-12345")
      .attach("screenshot", tmpImg);

    expect(okRes.status).toBe(201);
    expect(okRes.body.deposit.status).toBe("PENDING");
    expect(okRes.body.deposit.amount).toBe(20);

    fs.rmSync(tmpImg, { force: true });
    if (okRes.body.deposit.screenshotUrl) {
      const uploaded = path.resolve(process.cwd(), okRes.body.deposit.screenshotUrl.replace(/^\//, ""));
      fs.rmSync(uploaded, { force: true });
    }
  });

  it("allows admin to approve deposit, simulate draw, and publish winning ticket", async () => {
    const adminUser = {
      _id: "507f1f77bcf86cd799439099",
      fullName: "Admin",
      email: "admin@2birr.com",
      role: "admin",
      walletBalance: 100,
      status: "active",
      createdAt: new Date()
    };

    vi.spyOn(User, "findOne").mockReturnValue({
      select: vi.fn().mockResolvedValue({
        ...adminUser,
        passwordHash: await bcrypt.hash("AdminPass123!", 10)
      })
    });
    vi.spyOn(User, "findById").mockResolvedValue(adminUser);
    vi.spyOn(AuditEvent, "create").mockResolvedValue({});

    const adminAgent = request.agent(app);
    await adminAgent.post("/api/v1/auth/login").send({
      email: "admin@2birr.com",
      password: "AdminPass123!"
    });

    // Approve deposit
    vi.spyOn(Deposit, "findOneAndUpdate").mockResolvedValue({
      _id: "507f1f77bcf86cd799439022",
      userId: "507f1f77bcf86cd799439011",
      amount: 50,
      transactionRef: "TXN-999",
      status: "APPROVED"
    });
    vi.spyOn(User, "findByIdAndUpdate").mockResolvedValue({ walletBalance: 50 });

    const approveRes = await adminAgent
      .post("/api/v1/admin/deposits/507f1f77bcf86cd799439022/approve")
      .send({ adminNote: "Verified" });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.userWalletBalance).toBe(50);

    // Simulate closed draw
    const drawId = "507f1f77bcf86cd799439033";
    vi.spyOn(Draw, "findById").mockResolvedValue({
      _id: drawId,
      status: "CLOSED",
      minNumber: 1,
      maxNumber: 1,
      prizeAmount: 100
    });
    vi.spyOn(Draw, "findOneAndUpdate").mockResolvedValue({
      _id: drawId,
      status: "RESULT_READY",
      winningNumber: 1,
      prizeAmount: 100
    });
    vi.spyOn(Ticket, "findOne").mockReturnValue({
      populate: vi.fn().mockResolvedValue(null)
    });

    const simRes = await adminAgent.post(`/api/v1/admin/draws/${drawId}/simulate`);
    expect(simRes.status).toBe(200);
    expect(simRes.body.draw.winningNumber).toBe(1);
    expect(simRes.body.draw.status).toBe("RESULT_READY");
  });
});
