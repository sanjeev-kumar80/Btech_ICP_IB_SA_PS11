import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server";
import Owner from "../src/models/Owner.js";
import Feedback from "../src/models/Feedback.js";
import PendingAction from "../src/models/PendingAction.js";
import { changePassword, updateProfile } from "../src/controllers/auth.js";
import { listFeedback, submitFeedback, updateFeedbackStatus } from "../src/controllers/feedback.js";
import { listPending } from "../src/controllers/ledger.controller.js";
import { authOwner } from "../src/middleware/authOwner.js";
import { feedbackRateLimit } from "../src/middleware/feedbackRateLimit.js";
import { env } from "../src/config/env.js";

let mongo;
let owner;

function mockResponse() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    set(name, value) { this.headers[name] = value; return this; },
  };
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([Owner.init(), Feedback.init(), PendingAction.init()]);
});

beforeEach(async () => {
  await Promise.all([Owner.deleteMany({}), Feedback.deleteMany({}), PendingAction.deleteMany({})]);
  owner = await Owner.create({
    name: "Munim Owner", email: "owner@example.com", passwordHash: await bcrypt.hash("old-pass-123", 4), waNumber: "+919999999999",
    whitelist: [{ number: "+919999999999", role: "owner" }, { number: "+918888888888", role: "staff", requiresApproval: true }],
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("owner profile", () => {
  it("updates business details and keeps the owner and staff sender rules in sync", async () => {
    const res = mockResponse();
    await updateProfile({ owner, body: { name: "Asha Sharma", businessName: "Asha Kirana", businessType: "Retail", email: "asha@example.com", waNumber: "+911234567890" } }, res);
    const saved = await Owner.findById(owner._id);
    expect(res.body.data).toMatchObject({ name: "Asha Sharma", businessName: "Asha Kirana", businessType: "Retail", email: "asha@example.com", waNumber: "+911234567890" });
    expect(saved.whitelist.map((item) => item.toObject())).toEqual([
      { number: "+911234567890", role: "owner", requiresApproval: false },
      { number: "+918888888888", role: "staff", requiresApproval: true },
    ]);
  });

  it("changes the password and rejects tokens from revoked sessions", async () => {
    const res = mockResponse();
    await changePassword({ owner, body: { currentPassword: "old-pass-123", newPassword: "new-pass-456" } }, res);
    expect(res.body.data.owner.id.toString()).toBe(owner._id.toString());
    expect(jwt.verify(res.body.data.accessToken, env.AUTH_JWT_SECRET).version).toBe(1);
    expect(await bcrypt.compare("new-pass-456", (await Owner.findById(owner._id)).passwordHash)).toBe(true);

    const revokedToken = jwt.sign({ ownerId: owner._id.toString(), version: 0 }, env.AUTH_JWT_SECRET);
    const authRes = mockResponse();
    await authOwner({ get: () => `Bearer ${revokedToken}` }, authRes, () => {});
    expect(authRes.statusCode).toBe(401);
    expect(authRes.body.error.code).toBe("SESSION_REVOKED");
  });
});

describe("public feedback and owner inbox", () => {
  it("stores feedback for the active owner and lets the owner resolve it", async () => {
    const input = { name: "Riya", email: "riya@example.com", category: "suggestion", message: "Please add a way to export my customer list.", website: "" };
    const created = mockResponse();
    await submitFeedback({ body: input }, created);
    expect(created.statusCode).toBe(201);

    const listed = mockResponse();
    await listFeedback({ ownerId: owner._id, query: { page: "1", limit: "20" } }, listed);
    expect(listed.body.data).toMatchObject({ total: 1, page: 1, totalPages: 1 });
    expect(listed.body.data.items[0]).toMatchObject({ name: "Riya", email: "riya@example.com", status: "NEW" });

    const updated = mockResponse();
    await updateFeedbackStatus({ ownerId: owner._id, params: { id: listed.body.data.items[0]._id }, body: { status: "RESOLVED" } }, updated);
    expect(updated.body.data.status).toBe("RESOLVED");
  });

  it("limits repeated public feedback posts and returns a retry delay", () => {
    const ip = randomUUID();
    for (let count = 0; count < 5; count += 1) feedbackRateLimit({ ip }, mockResponse(), () => {});
    const res = mockResponse();
    feedbackRateLimit({ ip }, res, () => {});
    expect(res.statusCode).toBe(429);
    expect(Number(res.headers["Retry-After"])).toBeGreaterThan(0);
  });

  it("paginates the feedback inbox with a stable page envelope", async () => {
    await Feedback.insertMany(Array.from({ length: 23 }, (_, index) => ({
      ownerId: owner._id, name: `Customer ${index}`, email: `customer${index}@example.com`, category: "question", message: `Question number ${index} is long enough for feedback.`,
    })));
    const res = mockResponse();
    await listFeedback({ ownerId: owner._id, query: { page: "2", limit: "10" } }, res);
    expect(res.body.data).toMatchObject({ page: 2, limit: 10, total: 23, totalPages: 3 });
    expect(res.body.data.items).toHaveLength(10);
  });

  it("paginates active pending actions and excludes expired proposals", async () => {
    const now = Date.now();
    await PendingAction.insertMany(Array.from({ length: 23 }, (_, index) => ({
      ownerId: owner._id, proposal: { intent: "ADD_CREDIT", amountPaise: 100 + index }, prompt: `Review ${index}`, expiresAt: new Date(now + 60_000 + index),
    })));
    await PendingAction.create({ ownerId: owner._id, proposal: { intent: "ADD_CREDIT" }, prompt: "Expired", expiresAt: new Date(now - 1000) });
    const res = mockResponse();
    await listPending({ ownerId: owner._id, query: { page: "2", limit: "10" } }, res);
    expect(res.body.data).toMatchObject({ page: 2, limit: 10, total: 23, totalPages: 3 });
    expect(res.body.data.items).toHaveLength(10);
    expect(res.body.data.items.every((item) => item.prompt !== "Expired")).toBe(true);
  });
});
