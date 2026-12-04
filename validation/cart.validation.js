const Joi = require('joi');

const addToCartSchema = Joi.object({
  product: Joi.string().trim().hex().length(24).required(),
  name: Joi.string().trim().min(1).max(200).required(),
  quantity: Joi.number().integer().min(1).required(),
  price: Joi.number().min(0).required(),
  image: Joi.string().trim().uri({ scheme: ['http', 'https'] }).required(),
});

const updateCartItemSchema = Joi.object({
  quantity: Joi.number().integer().min(1).required(),
});

const applyCouponSchema = Joi.object({
  code: Joi.string().trim().min(1).max(50).required(),
});

const validateAddToCart = (req, res, next) => {
  const { error } = addToCartSchema.validate(req.body);

  if (error) {
    return res.status(400).json({
      message: error.details[0].message,
    });
  }

  next();
};

const validateUpdateCartItem = (req, res, next) => {
  const { error } = updateCartItemSchema.validate(req.body);

  if (error) {
    return res.status(400).json({
      message: error.details[0].message,
    });
  }

  next();
};

const validateApplyCoupon = (req, res, next) => {
  const { error } = applyCouponSchema.validate(req.body);

  if (error) {
    return res.status(400).json({
      message: error.details[0].message,
    });
  }

  next();
};

module.exports = {
  addToCartSchema,
  updateCartItemSchema,
  applyCouponSchema,
  validateAddToCart,
  validateUpdateCartItem,
  validateApplyCoupon,
};