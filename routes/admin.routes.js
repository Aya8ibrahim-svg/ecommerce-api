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
const {getAllOrders, getOrderById, updateOrderStatus} = require("../controllers/adminOrder.controller")

router.use(protect, adminOnly);

router.get('/dashboard', getDashboardStats);
router.get('/carts', getAllCarts);
router.get('/wishlists', getAllWishlists);
router.get('/wishlists/stats', getWishlistStats);
router.get('/orders',getAllOrders)
router.get('/orders/:id',getOrderById)
router.patch('/orders/:id/status',updateOrderStatus)

module.exports = router;
