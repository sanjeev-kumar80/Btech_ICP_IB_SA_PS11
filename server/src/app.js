
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "DevSpace API is running",
    environment: process.env.NODE_ENV
  });
});

app.use("/api/v1", require("./routes/ledger.routes"));

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: `Route not found: ${req.originalUrl}` }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error(err.message);

  res.status(err.statusCode || 500).json({
    success: false,
    error: { code: err.code || "INTERNAL_SERVER_ERROR", message: err.statusCode ? err.message : "Internal Server Error" }
  });
});

module.exports = app;
