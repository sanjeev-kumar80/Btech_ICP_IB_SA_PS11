import "dotenv/config";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { env } from "../src/config/env.js";
import Owner from "../src/models/Owner.js";
import Contact from "../src/models/Contact.js";
import { processJob } from "../src/orchestrator.js";
import { getBalance } from "../src/services/ledger.service.js";

await mongoose.connect(env.MONGO_URI);
const owner = await Owner.findOne();
if (!owner) throw new Error("Run npm run seed before the smoke test");
const token = jwt.sign({ ownerId: owner._id.toString() }, env.AUTH_JWT_SECRET, { expiresIn: "1h" });
console.log("Login token:", token.slice(0, 24) + "...");

const result = await processJob({
  ownerId: owner._id,
  waMessageId: `smoke-${Date.now()}`,
  from: owner.waNumber,
  kind: "TEXT",
  text: "Naman ke naam pe sau rupaye udhaar",
  receivedAt: new Date()
});

const naman = await Contact.findOne({ ownerId: owner._id, normalizedName: "naman" });
const balance = await getBalance(naman._id, owner._id);
console.log("Process result:", JSON.stringify(result));
console.log("Naman balance paise:", balance);
console.log("Naman balance rupees:", (balance / 100).toFixed(2));

await mongoose.disconnect();
