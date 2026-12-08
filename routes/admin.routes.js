const express = require('express');
const router = express.Router();

const { protect } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');
const {
  getDashboardStats,
  getAllCarts,
  getAllWishlists,
  getWishlistStats,
} = require('../controllers/adminDashboard.controller');

router.use(protect, adminOnly);

router.get('/dashboard', getDashboardStats);
router.get('/carts', getAllCarts);
router.get('/wishlists', getAllWishlists);
router.get('/wishlists/stats', getWishlistStats);

module.exports = router;
