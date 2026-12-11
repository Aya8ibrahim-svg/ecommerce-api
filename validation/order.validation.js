<<<<<<< HEAD
const Joi = require('joi');

const text = (label, max) =>
  Joi.string().trim().min(2).max(max).required().messages({
    'string.empty': `${label} is required`,
    'string.min': `${label} is too short`,
    'string.max': `${label} is too long`,
    'any.required': `${label} is required`,
  });

const createOrderBody = Joi.object({
  shippingAddress: Joi.object({
    fullName: text('fullName', 100),
    phone: Joi.string()
      .trim()
      .pattern(/^[0-9+\-\s]{7,20}$/)
      .required()
      .messages({
        'string.pattern.base': 'phone is not valid',
        'any.required': 'phone is required',
        'string.empty': 'phone is required',
      }),
    country: text('country', 60),
    city: text('city', 60),
    address: text('address', 200),
    postalCode: Joi.string().trim().max(20).allow('', null),
  }).required().messages({ 'any.required': 'shippingAddress is required' }),

  paymentMethod: Joi.string()
    .valid('cash', 'stripe', 'paypal', 'paymob')
    .default('cash'),

  customerNote: Joi.string().trim().max(1000).allow('', null),
});

const orderIdSchema = Joi.object({
  id: Joi.string().hex().length(24).required(),
=======
const joi = require('joi');
const orderIdSchema = joi.object({
  id: joi.string().hex().length(24).required(),
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
});

const validateOrderId = (req, res, next) => {
  const result = orderIdSchema.validate(req.params);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

<<<<<<< HEAD
  return next();
};

module.exports = { createOrderBody, validateOrderId };
=======
  next();
};

module.exports = { validateOrderId };
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
