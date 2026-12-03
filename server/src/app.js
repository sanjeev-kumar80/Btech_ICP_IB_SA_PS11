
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
import { env } from "./config/env.js";
import { getStatus } from "./bot/wa.client.js";

const app = express();

app.use(helmet());
app.use(cors({
  origin: env.DASHBOARD_URL,
  credentials: true
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get(["/", "/health", "/api/v1/health"], (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: "ok" },
    message: "Munim AI API is running"
  });
});

app.get("/api/v1/wa/status", (req, res) => {
  res.status(200).json(getStatus());
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: "ok" },
    message: "Munim AI API is running"
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/contacts", contactRoutes);
app.use("/api/v1/pending", pendingRoutes);
app.use("/api/v1/voice", voiceRoutes);
app.use("/api/v1/settings", settingsRoutes);
app.use("/api/v1/wa", whatsappRoutes);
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
