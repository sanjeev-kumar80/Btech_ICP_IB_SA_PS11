import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { env } from "../src/config/env.js";
import Owner from "../src/models/Owner.js";
import Contact from "../src/models/Contact.js";
import Entry from "../src/models/Entry.js";

await mongoose.connect(env.MONGO_URI);
await Promise.all([Entry.deleteMany({}), Contact.deleteMany({}), Owner.deleteMany({})]);

const owner = await Owner.create({
  name: "Munim Owner",
  email: "owner@munim.local",
  passwordHash: await bcrypt.hash("Munim@123", 12),
  waNumber: "919999999999",
  whitelist: [{ number: "919999999999", role: "owner", requiresApproval: false }]
});

const names = ["Raman", "Naman", "Amit", "Priya", "Suresh", "Geeta", "Rahul", "Pooja", "Imran", "Kavita"];
const contacts = await Contact.insertMany(names.map((name, index) => ({
  ownerId: owner._id,
  name,
  aliases: index < 2 ? [name === "Raman" ? "Ramu" : "Namu"] : [],
  phone: `919800000${String(index).padStart(3, "0")}`,
  normalizedName: name.toLowerCase(),
  balancePaise: 0
})));

const entries = [];
for (let i = 0; i < 30; i++) {
  const contact = contacts[i % contacts.length];
  const credit = i % 3 !== 0;
  entries.push({
    ownerId: owner._id,
    contactId: contact._id,
    type: credit ? "ADD_CREDIT" : "PAYMENT_RECEIVED",
    amountPaise: (i + 1) * 100,
    direction: credit ? 1 : -1,
    note: `Seed entry ${i + 1}`,
    date: new Date(Date.now() - i * 86400000),
    source: i % 4 === 0 ? "voice" : "manual",
    by: "owner"
  });
}
await Entry.insertMany(entries);

for (const contact of contacts) {
  const balance = await Entry.aggregate([
    { $match: { contactId: contact._id } },
    { $group: { _id: null, balancePaise: { $sum: { $multiply: ["$amountPaise", "$direction"] } } } }
  ]);
  await Contact.updateOne({ _id: contact._id }, {
    $set: { balancePaise: balance[0]?.balancePaise || 0, lastEntryAt: new Date() }
  });
}

console.log(JSON.stringify({
  owner: { email: owner.email, password: "Munim@123" },
  contacts: contacts.length,
  entries: entries.length
}, null, 2));
await mongoose.disconnect();
