const WINDOW_MS = 15 * 60 * 1000;
const MAX_SUBMISSIONS = 5;
const visitors = new Map();

export function feedbackRateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || "unknown";
  let visitor = visitors.get(key);
  if (!visitor || visitor.resetAt <= now) visitor = { count: 0, resetAt: now + WINDOW_MS };

  if (visitor.count >= MAX_SUBMISSIONS) {
    res.set("Retry-After", String(Math.ceil((visitor.resetAt - now) / 1000)));
    return res.status(429).json({ success: false, error: { code: "RATE_LIMITED", message: "Too many messages. Please try again later." } });
  }

  visitor.count += 1;
  visitors.set(key, visitor);
  if (visitors.size > 5000) {
    for (const [visitorKey, value] of visitors) if (value.resetAt <= now) visitors.delete(visitorKey);
    while (visitors.size > 5000) visitors.delete(visitors.keys().next().value);
  }
  return next();
}
