const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
<<<<<<< HEAD
const { createOrderBody, validateOrderId } = require("../validation/order.validation");
=======
const { createOrderBody } = require('../validation/order.validator');
const { validateOrderId } = require("../validation/order.validation");
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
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