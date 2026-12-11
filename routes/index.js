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
const cartRoutes = require("./cart.route");

const adminRoutes = require("./admin.route");

const userRoutes = require("./user.route");
const paymentRoutes = require("./payment.routes");


router.use("/api/auth", authRoutes);
router.use("/api/profile", profileRoutes);
router.use("/api/orders", orderRoutes);
router.use("/api/products", productRoutes);
router.use("/api/wishlists", wishlistRoutes);
router.use("/api/categories", categoryRoutes);
router.use("/api/subcategories", subcategoryRoutes);
router.use("/api/admin", adminRoutes);
router.use("/api/carts", cartRoutes);
router.use("/api/users", userRoutes);
router.use("/payments", paymentRoutes);

 feature/admin-carts-wishlists

router.use("/api/admin", adminRoutes);

module.exports = router;

module.exports = router;


module.exports = router;
 dev
