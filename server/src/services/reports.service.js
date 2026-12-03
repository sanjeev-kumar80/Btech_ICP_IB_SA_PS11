import mongoose from "mongoose";
import Entry from "../models/Entry.js";

export async function getAging(ownerId, now = new Date()) {
  const entries = await Entry.find({ ownerId }).sort({ date: 1, _id: 1 }).select("contactId amountPaise direction date").lean();
  const lotsByContact = new Map();
  for (const entry of entries) {
    const key = String(entry.contactId);
    const lots = lotsByContact.get(key) || [];
    let remaining = entry.amountPaise;
    if (entry.direction > 0) {
      lots.push({ remaining, date: entry.date });
    } else {
      for (const lot of lots) {
        if (remaining <= 0) break;
        const applied = Math.min(lot.remaining, remaining);
        lot.remaining -= applied;
        remaining -= applied;
      }
    }
    lotsByContact.set(key, lots);
  }

  const totals = { "0-7 days": 0, "8-30 days": 0, "30+ days": 0 };
  for (const lots of lotsByContact.values()) {
    for (const lot of lots) {
      if (!lot.remaining) continue;
      const age = Math.max(0, Math.floor((now - new Date(lot.date)) / 86400000));
      const bucket = age <= 7 ? "0-7 days" : age <= 30 ? "8-30 days" : "30+ days";
      totals[bucket] += lot.remaining;
    }
  }
  return Object.entries(totals).map(([bucket, amountPaise]) => ({ bucket, amountPaise }));
}

export async function getMonthly(ownerId, months = 6, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
  const rows = await Entry.aggregate([
    { $match: { ownerId: new mongoose.Types.ObjectId(String(ownerId)), date: { $gte: start } } },
    { $group: {
      _id: { year: { $year: "$date" }, month: { $month: "$date" } },
      creditPaise: { $sum: { $cond: [{ $in: ["$type", ["CREDIT", "ADD_CREDIT"]] }, "$amountPaise", 0] } },
      collectionPaise: { $sum: { $cond: [{ $eq: ["$type", "PAYMENT_RECEIVED"] }, "$amountPaise", 0] } },
    } },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);
  const byPeriod = new Map(rows.map((row) => [`${row._id.year}-${row._id.month}`, row]));
  return Array.from({ length: months }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - months + 1 + index, 1);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
    const row = byPeriod.get(key);
    return {
      month: date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      creditPaise: row?.creditPaise || 0,
      collectionPaise: row?.collectionPaise || 0,
    };
  });
}

export async function getOwnerReport(ownerId) {
  const [aging, monthly] = await Promise.all([getAging(ownerId), getMonthly(ownerId)]);
  return { aging, monthly };
}

export async function exportOwnerCsv(ownerId) {
  return Entry.find({ ownerId }).populate("contactId", "name").sort({ date: -1 }).lean();
}
