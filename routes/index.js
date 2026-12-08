const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");
const profileRoutes = require("./profile.route");
const productRoutes = require("./product.routes");
const categoryRoutes = require('./category.routes');
const subcategoryRoutes = require('./subcategory.routes');
const adminRoutes = require('./admin.routes');

// Auth routes
router.use("/api/auth", authRoutes);

// Profile routes
router.use("/api/profile", profileRoutes);
//product routes
router.use("/api/products",productRoutes);
//category
router.use('/api/categories',categoryRoutes)
router.use('/api/subcategories',subcategoryRoutes)
router.use('/api/admin', adminRoutes);

module.exports = router;
