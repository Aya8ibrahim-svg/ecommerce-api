require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const connectDB = require("./DB/connection.js");
const errorHandler = require("./middleware/errorHandler");
const router = require("./routes/index.js");
const stripeWebhook = require(
  "./controllers/webhook.controller"
);

const app = express();
const PORT = process.env.PORT || 5000;

// Stripe Webhook BEFORE express.json()
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

<<<<<<< HEAD
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000,http://localhost:5000")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
=======
app.use(cors());
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
app.use(morgan("dev"));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

app.use(router);

app.get("/", (req, res) => {
  res.json({ message: "API is running" });
});

app.use(errorHandler);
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
