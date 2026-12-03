import { getOwnerReport, getDashboardSummary as getSummary, exportOwnerCsv } from "../services/reports.service.js";
import { cacheAside } from "../services/cache.service.js";

export async function getReports(req, res) {
  const data = await cacheAside({ ownerId: req.ownerId, namespace: "owner-reports", ttlSeconds: 20, load: () => getOwnerReport(req.ownerId) });
  return res.json({ success: true, data, message: "Reports fetched" });
}

export async function getDashboardSummary(req, res) {
  const data = await cacheAside({ ownerId: req.ownerId, namespace: "dashboard-summary", ttlSeconds: 12, load: () => getSummary(req.ownerId) });
  return res.json({ success: true, data, message: "Dashboard summary fetched" });
}

export async function exportCsv(req, res) {
  const entries = await exportOwnerCsv(req.ownerId);
  const columns = ["date", "contact", "type", "amountPaise", "direction", "note", "source", "by", "reversesEntryId"];
  const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const lines = [columns.join(","), ...entries.map((entry) => [
    entry.date?.toISOString?.() || entry.date,
    entry.contactId?.name,
    entry.type,
    entry.amountPaise,
    entry.direction,
    entry.note,
    entry.source,
    entry.by,
    entry.reversesEntryId,
  ].map(escape).join(","))];
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=munim-ledger.csv");
  return res.send(`\uFEFF${lines.join("\r\n")}`);
}
