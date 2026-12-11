const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createOrderBody } = require('../validation/order.validator');
const { validateOrderId } = require("../validation/order.validation");
const {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
} = require("../controllers/order.controller");


router.use(protect);
router.post('/', validate(createOrderBody), createOrder);
router.get("/my", getMyOrders);
router.get("/my/:id", validateOrderId, getOrderById);
router.patch("/my/:id/cancel", validateOrderId, cancelOrder);

module.exports = router;