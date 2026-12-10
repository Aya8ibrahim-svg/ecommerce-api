const express = require("express");
const router = express.Router();
const {getMyOrders,getOrderById,cancelOrder,} = require("../controllers/order.controller");
const { protect } = require("../middleware/auth");

router.use(protect);
router.get("/my", getMyOrders);
router.get("/my/:id", getOrderById);
router.patch("/my/:id/cancel", cancelOrder);

module.exports = router;