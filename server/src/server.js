
import "dotenv/config";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

const startServer = async () => {
  await connectDB(env.MONGO_URI);
  app.listen(env.PORT, () => {
    console.log(`Munim AI server: http://localhost:${env.PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});
