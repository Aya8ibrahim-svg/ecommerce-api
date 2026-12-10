const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");

const orderRoutes = require("./order.route");

const profileRoutes = require("./profile.route");

// Auth routes
router.use("/api/auth", authRoutes);
// Profile routes
router.use("/api/profile", profileRoutes);
//order routes 
router.use("/api/orders", orderRoutes);

module.exports = router;

