
import "dotenv/config";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { initializeWhatsApp } from "./bot/wa.client.js";

const startServer = async () => {
  await connectDB(env.MONGO_URI);
  initializeWhatsApp().catch((error) => {
    console.error("WhatsApp initialization failed:", error.message);
  });
  app.listen(env.PORT, () => {
    console.log(`Munim AI server: http://localhost:${env.PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});
