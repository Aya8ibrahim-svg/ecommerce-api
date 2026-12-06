const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");
const profileRoutes = require("./profile.route");
const productRoutes = require("./product.routes");
const categoryRoutes = require('./category.routes');
const subcategoryRoutes = require('./subcategory.routes'); 
const cartRoutes = require("./cart.route");
const wishlistRoutes = require("./wishlist.route");

// Auth routes
router.use("/api/auth", authRoutes);

// Profile routes
router.use("/api/profile", profileRoutes);

//product routes
router.use("/api/products",productRoutes);
//category
router.use('/api/categories',categoryRoutes)
router.use('/api/subcategories',subcategoryRoutes) 

// Wishlist routes
router.use("/api/wishlists", wishlistRoutes);

// Cart routes
router.use("/api/carts", cartRoutes);

module.exports = router;
