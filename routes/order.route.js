const express = require("express");
const router = express.Router();
const {getMyOrders,getOrderById,cancelOrder,} = require("../controllers/order.controller");
const { protect } = require("../middleware/auth");
const { validateOrderId } = require("../validation/order.validation");

router.use(protect);
router.get("/my", getMyOrders);
router.get("/my/:id", validateOrderId, getOrderById);
router.patch("/my/:id/cancel", validateOrderId, cancelOrder);

module.exports = router;