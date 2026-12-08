const express = require("express");

const router = express.Router();

const authRoutes = require("./auth.route");
const profileRoutes = require("./profile.route");
const productRoutes = require("./product.routes");
const wishlistRoutes = require("./wishlist.route");
const categoryRoutes = require('./category.routes');
 feat/admin-dashboard
const subcategoryRoutes = require('./subcategory.routes');
const adminRoutes = require('./admin.routes');

const subcategoryRoutes = require('./subcategory.routes'); 
const cartRoutes = require("./cart.route");
 dev

router.use("/api/auth", authRoutes);

router.use("/api/profile", profileRoutes);


router.use("/api/products",productRoutes);

router.use("/api/wishlists", wishlistRoutes);

router.use('/api/categories',categoryRoutes)
 feat/admin-dashboard
router.use('/api/subcategories',subcategoryRoutes)
router.use('/api/admin', adminRoutes);


router.use('/api/subcategories',subcategoryRoutes) 
 dev

router.use("/api/carts", cartRoutes);

module.exports = router;
