const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createOrderBody } = require('../validation/order.validator');
const { createOrder } = require('../controllers/order.controller');

router.post('/', protect, validate(createOrderBody), createOrder);

module.exports = router;