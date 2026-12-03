const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");
const profileRoutes = require("./profile.route");
const wishlistRoutes = require("./wishlist.route");

// Auth routes
router.use("/api/auth", authRoutes);

// Profile routes
router.use("/api/profile", profileRoutes);

// Wishlist routes
router.use("/api/wishlists", wishlistRoutes);

module.exports = router;
