const dotenv = require("dotenv");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const connectDB = require("./DB/connection.js");
const errorHandler = require("./middleware/errorHandler")
const app = express();


dotenv.config();
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

// Routes
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);


const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
  res.json({ message: "API is running" })
});


///Error Handling
app.use(errorHandler)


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