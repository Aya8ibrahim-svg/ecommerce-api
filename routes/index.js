const express = require("express");
const router = express.Router();

const authRoutes = require("./auth.route");
const orderRoutes = require("./order.route");
const profileRoutes = require("./profile.route");
const userRoutes = require("./user.route");
const productRoutes = require("./product.routes");
const wishlistRoutes = require("./wishlist.route");
<<<<<<< HEAD
const categoryRoutes = require("./category.routes");
const subcategoryRoutes = require("./subcategory.routes");
const cartRoutes = require("./cart.route");
const orderRoutes = require("./order.route");
const paymentRoutes = require("./payment.routes");
const adminRoutes = require("./admin.route");

router.use("/api/auth", authRoutes);
router.use("/api/profile", profileRoutes);
router.use("/api/users", userRoutes);
=======
const categoryRoutes = require('./category.routes');
const subcategoryRoutes = require('./subcategory.routes');
const adminRoutes = require('./admin.routes');
const cartRoutes = require("./cart.route");
 feat/testing-endpoint-modification

router.use("/api/auth", authRoutes);
=======
 dev

const adminRoutes = require("./admin.route");

 feat/testing-endpoint-modification
router.use("/api/products",productRoutes);

const userRoutes = require("./user.route");
const paymentRoutes = require("./payment.routes");

 dev

router.use("/api/auth", authRoutes);
router.use("/api/profile", profileRoutes);
router.use("/api/orders", orderRoutes);
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
router.use("/api/products", productRoutes);
router.use("/api/wishlists", wishlistRoutes);
router.use("/api/categories", categoryRoutes);
router.use("/api/subcategories", subcategoryRoutes);
<<<<<<< HEAD
router.use("/api/carts", cartRoutes);
router.use("/api/orders", orderRoutes);
router.use("/api/payments", paymentRoutes);
=======
router.use("/api/admin", adminRoutes);
router.use("/api/carts", cartRoutes);
router.use("/api/users", userRoutes);
router.use("/payments", paymentRoutes);

 feat/testing-endpoint-modification
router.use('/api/categories',categoryRoutes);

router.use('/api/admin', adminRoutes);

router.use('/api/subcategories',subcategoryRoutes) ;

 feature/admin-carts-wishlists

>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
router.use("/api/admin", adminRoutes);

module.exports = router;

module.exports = router;
 dev


module.exports = router;
 dev
