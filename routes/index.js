const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");

const orderRoutes = require("./order.route");

const profileRoutes = require("./profile.route");
const productRoutes = require("./product.routes");
const wishlistRoutes = require("./wishlist.route");
const categoryRoutes = require('./category.routes');
const subcategoryRoutes = require('./subcategory.routes');
const adminRoutes = require('./admin.routes');

const subcategoryRoutes = require('./subcategory.routes'); 
const cartRoutes = require("./cart.route");

const paymentRoutes = require("./payment.routes");

router.use("/api/auth", authRoutes);
// Profile routes

router.use("/api/profile", profileRoutes);
//order routes 
router.use("/api/orders", orderRoutes);

router.use("/api/products",productRoutes);

router.use("/api/wishlists", wishlistRoutes);

router.use('/api/categories',categoryRoutes)

router.use('/api/subcategories',subcategoryRoutes)

router.use('/api/admin', adminRoutes);

router.use('/api/subcategories',subcategoryRoutes) 

router.use("/api/carts", cartRoutes);

router.use("/payments", paymentRoutes);

module.exports = router;

