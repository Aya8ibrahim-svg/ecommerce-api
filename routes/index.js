const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");
const profileRoutes = require("./profile.route");
const userRoutes = require("./user.route");
const productRoutes = require("./product.routes");
const wishlistRoutes = require("./wishlist.route");
const categoryRoutes = require("./category.routes");
const subcategoryRoutes = require("./subcategory.routes");
const cartRoutes = require("./cart.route");
const orderRoutes = require("./order.route");
const paymentRoutes = require("./payment.routes");
const adminRoutes = require("./admin.route");

router.use("/api/auth", authRoutes);
router.use("/api/profile", profileRoutes);
router.use("/api/users", userRoutes);
router.use("/api/products", productRoutes);
router.use("/api/wishlists", wishlistRoutes);
router.use("/api/categories", categoryRoutes);
router.use("/api/subcategories", subcategoryRoutes);
router.use("/api/carts", cartRoutes);
router.use("/api/orders", orderRoutes);
router.use("/api/payments", paymentRoutes);
router.use("/api/admin", adminRoutes);

module.exports = router;
