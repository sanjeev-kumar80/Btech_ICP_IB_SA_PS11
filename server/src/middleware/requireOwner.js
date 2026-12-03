const jwt = require("jsonwebtoken");

function requireOwner(req, res, next) {
  if (req.user?.ownerId || req.user?._id || req.user?.id) return next();
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : req.cookies?.accessToken;
  const secret = process.env.AUTH_JWT_SECRET;
  if (!token || !secret) return res.status(401).json({ success: false, error: { code: "UNAUTHENTICATED", message: "Owner authentication required" } });
  try {
    const payload = jwt.verify(token, secret);
    const ownerId = payload.ownerId || payload.sub || payload.id;
    if (!ownerId) return res.status(401).json({ success: false, error: { code: "INVALID_TOKEN", message: "Token has no owner identifier" } });
    req.user = { ...payload, ownerId };
    return next();
  } catch {
    return res.status(401).json({ success: false, error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } });
  }
}

module.exports = requireOwner;
