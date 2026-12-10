import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000, // fail fast — don't buffer for 10 s
      socketTimeoutMS: 45000,
    });
    console.log(`✅  MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("❌  MongoDB connection failed:", error.message);
    console.error(
      "\n👉  Check:\n" +
      "    1. Atlas → Network Access → your IP is whitelisted (or 0.0.0.0/0)\n" +
      "    2. Atlas → Database Access → username & password are correct\n" +
      "    3. Your internet connection is active\n"
    );
    process.exit(1); // crash the server immediately so you see the error
  }
};

export default connectDB;
