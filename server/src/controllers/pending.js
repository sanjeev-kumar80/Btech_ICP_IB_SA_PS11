import PendingAction from "../models/PendingAction.js";

export const listPending = async (req, res) => {
  const items = await PendingAction.find({
    ownerId: req.ownerId,
    status: "PENDING",
    expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 }).lean();
  res.json({
    success: true,
    data: { items, page: 1, limit: items.length, total: items.length, totalPages: 1 },
    message: "Pending actions fetched"
  });
};
