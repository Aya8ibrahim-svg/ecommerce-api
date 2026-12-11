const express= require("express");
const router = express.Router();
const {protect}= require("../middleware/auth");
const adminOnly= require("../middleware/adminOnly");
const validate= require("../middleware/validate");
const {adminPaginationSchema}= require("../validation/admin.validation");

const{
    getAllCarts,
    getAllWishlists,
<<<<<<< HEAD
    getWishlistStats,
    getDashboardStats}= require("../controllers/admin.controller");
const {
    getAllOrders,
    getOrderById,
    updateOrderStatus
} = require("../controllers/adminOrder.controller");

router.use(protect, adminOnly);

router.get("/dashboard", getDashboardStats);
=======
    getWishlistStats}= require("../controllers/admin.controller");

router.use(protect, adminOnly);

>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
router.get("/carts",validate(adminPaginationSchema,"query"),getAllCarts);
router.get("/wishlists",validate(adminPaginationSchema,"query"),getAllWishlists);
router.get("/wishlists/stats",getWishlistStats);

<<<<<<< HEAD
// Admin Orders
router.get("/orders", getAllOrders);
router.get("/orders/:id", getOrderById);
router.patch("/orders/:id/status", updateOrderStatus);

=======
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
module.exports= router;
