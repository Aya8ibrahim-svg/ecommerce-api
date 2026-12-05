const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");
const profileRoutes = require("./profile.route");
const wishlistRoutes = require("./wishlist.route");
const productRoutes = require("./product.routes");


// Auth routes
router.use("/api/auth", authRoutes);

// Profile routes
router.use("/api/profile", profileRoutes);
//product routes
router.use("/api/products",productRoutes);

// Wishlist routes
router.use("/api/wishlists", wishlistRoutes);

module.exports = router;
