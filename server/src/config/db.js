
import mongoose from "mongoose";

export const connectDB = async (uri) => {
  mongoose.set("bufferCommands", false);
  const conn = await mongoose.connect(uri, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 8_000,
    waitQueueTimeoutMS: 5_000,
  });
  console.log(`MongoDB Connected: ${conn.connection.host}`);
  return conn;
};
