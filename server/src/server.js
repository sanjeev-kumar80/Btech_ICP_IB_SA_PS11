
require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const { initializeWhatsApp } = require("./bot/wa.client");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    initializeWhatsApp().catch((error) => {
      console.error("WhatsApp initialization failed:", error.message);
    });

    app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log(" Exam Backend Started");
      console.log(` Server: http://localhost:${PORT}`);
      console.log(` Health: http://localhost:${PORT}/api/health`);
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
