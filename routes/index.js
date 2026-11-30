const express = require("express");
const authRouter = require("./auth.route");
const otpRoutes = require("./auth");
const authRoutes = require("./auth_routes");
const profileRoutes = require("./ProfileRoutes");
const forgotPasswordRoutes = require("./auth.routes");

const router = express.Router();

router.use("/api/auth", authRouter);
router.use("/auth", otpRoutes);
router.use("/auth", authRoutes);
router.use("/api", profileRoutes);
router.use("/api/auth", forgotPasswordRoutes);

module.exports = router; 