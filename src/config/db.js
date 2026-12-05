import mongoose from "mongoose";
import env from "./env.js";

const connectDB = async () => {
  await mongoose.connect(env.mongodbUri);

  console.log("MongoDB connected successfully");
};

const disconnectDB = async () => {
  await mongoose.disconnect();

  console.log("MongoDB disconnected successfully");
};

export { disconnectDB };
export default connectDB;
