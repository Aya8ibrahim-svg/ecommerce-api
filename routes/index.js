const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");
const profileRoutes = require("./profile.route");
const productRoutes = require("./product.routes");
const wishlistRoutes = require("./wishlist.route");
const categoryRoutes = require('./category.routes');
const subcategoryRoutes = require('./subcategory.routes');
const adminRoutes = require('./admin.routes');
const orderRoutes = require('./order.route');
const cartRoutes = require("./cart.route");


router.use("/api/auth", authRoutes);

router.use("/api/profile", profileRoutes);

router.use("/api/products",productRoutes);

router.use("/api/wishlists", wishlistRoutes);

router.use('/api/categories',categoryRoutes)

router.use('/api/subcategories',subcategoryRoutes)

router.use('/api/admin', adminRoutes);

router.use("/api/carts", cartRoutes);

router.use('/api/orders', orderRoutes);

module.exports = router;
