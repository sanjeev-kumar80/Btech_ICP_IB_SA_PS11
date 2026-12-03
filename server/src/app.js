
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import authRoutes from "./routes/auth.js";
import contactRoutes from "./routes/contacts.js";
import ledgerRoutes from "./routes/ledger.routes.js";
import pendingRoutes from "./routes/pending.js";
import voiceRoutes from "./routes/voice.js";
import settingsRoutes from "./routes/settings.js";
import whatsappRoutes from "./routes/whatsapp.js";
import reportsRoutes from "./routes/reports.js";
import remindersRoutes from "./routes/reminders.js";
import feedbackRoutes from "./routes/feedback.js";
import { env } from "./config/env.js";
import { responseCompression } from "./middleware/responseCompression.js";

const app = express();
app.set("trust proxy", env.TRUST_PROXY_HOPS);

app.use(helmet());
app.use(responseCompression);
const allowedOrigins = new Set([
  env.DASHBOARD_URL,
  env.CLIENT_URL,
  ...env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean),
]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
  credentials: true
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get(["/", "/health", "/api/v1/health", "/api/health"], async (req, res, next) => {
  try {
    const { checkDependencies } = await import("./services/health.service.js");
    const ollamaModel = typeof req.query.ollamaModel === "string" && req.query.ollamaModel.length <= 100 ? req.query.ollamaModel || undefined : undefined;
    res.set("Cache-Control", "public, max-age=0, s-maxage=15, stale-while-revalidate=30");
    res.json({ success: true, data: await checkDependencies({ ollamaModel }), message: "Munim AI service health" });
  } catch (error) { next(error); }
});

app.use("/api/v1", (req, res, next) => {
  res.set({
    "Cache-Control": "private, no-store, max-age=0",
    Pragma: "no-cache",
    Vary: "Authorization, Origin",
  });
  next();
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/contacts", contactRoutes);
app.use("/api/v1/pending", pendingRoutes);
app.use("/api/v1/voice", voiceRoutes);
app.use("/api/v1/settings", settingsRoutes);
app.use("/api/v1/wa", whatsappRoutes);
app.use("/api/v1/reports", reportsRoutes);
app.use("/api/v1/reminders", remindersRoutes);
app.use("/api/v1/feedback", feedbackRoutes);
app.use("/api/v1", ledgerRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: `Route not found: ${req.originalUrl}` }
  });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const isValidationError = err.name === "ZodError" || err.type === "entity.parse.failed";
  const statusCode = err.statusCode || err.status || (isValidationError ? 400 : 500);
  const code = err.code === "entity.parse.failed"
    ? "VALIDATION_ERROR"
    : err.code || (isValidationError ? "VALIDATION_ERROR" : "INTERNAL_ERROR");
  if (process.env.NODE_ENV !== "test") {
    if (isValidationError) console.error(`Request validation failed: ${err.message}`);
    else console.error(err);
  }
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message: err.name === "ZodError" ? err.issues[0]?.message || "Invalid request" : isValidationError ? "Malformed JSON request body" : err.message
    }
  });
});

export default app;
