const mongoose = require('mongoose');
// Connect to MongoDB
const connectDB = async () => {
    if (!process.env.MONGO_URL) {
        throw new Error("MONGO_URL is not defined");
    }

    try{
        await mongoose.connect(process.env.MONGO_URL,{serverSelectionTimeoutMS: 10000});
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        throw error; // let index.js decide what to do
    }
}

// Connection event listeners
let isFirstConnection = true;

mongoose.connection.on("connected", () => {
  if (isFirstConnection) {
    console.log("MongoDB connected");
    isFirstConnection = false;
  }
});

mongoose.connection.on("reconnected", () => {
  console.log("MongoDB reconnected");
});

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB disconnected");
});

mongoose.connection.on("error", (err) => {
  console.error("MongoDB connection error:", err.message);
});

module.exports = connectDB;
