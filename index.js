const dotenv = require("dotenv");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const connectDB = require("./DB/connection.js");
const errorHandler = require("./middleware/errorHandler");
const otpRoutes = require("./routes/auth");
const authRoutes = require("./routes/auth_routes");
const profileRoutes = require("./routes/ProfileRoutes");

const app = express();

dotenv.config();
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.json({ message: "API is running" });
});

app.use("/auth", otpRoutes);
app.use("/auth", authRoutes);

// Routes

const forgotPasswordRoutes = require("./routes/auth.routes");
app.use("/api/auth", forgotPasswordRoutes);


app.use("/api", profileRoutes);

app.use(errorHandler);
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();