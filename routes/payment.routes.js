const express = require("express");

const router = express.Router();

const paymentController = require("../controllers/payment.controller");
const { protect } = require("../middleware/auth");

router.post(
  "/:orderId/intent",
  protect,
  paymentController.createPaymentIntent,
);

module.exports = router;
