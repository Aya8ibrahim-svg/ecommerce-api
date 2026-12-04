const Joi = require('joi');

const createProductSchema = Joi.object({
  name: Joi.string().trim().min(3).max(150).required(),
  description: Joi.string().trim().min(20).max(2000).required(),
  price: Joi.number().min(0).required(),
  priceAfterDiscount: Joi.number().min(0).allow(null).optional(),
  stock: Joi.number().integer().min(0).required(),
  category: Joi.string().trim().hex().length(24).required(),
  subcategory: Joi.string().trim().hex().length(24).allow(null).optional(),
  brand: Joi.string().trim().max(100).optional(),
  imageCover: Joi.string().trim().uri({ scheme: ['http', 'https'] }).required(),
  images: Joi.array()
    .items(Joi.string().trim().uri({ scheme: ['http', 'https'] }))
    .max(10)
    .optional(),
  isActive: Joi.boolean().optional(),
  isFeatured: Joi.boolean().optional(),
});

const validateCreateProduct = (req, res, next) => {
  const { error } = createProductSchema.validate(req.body);

  if (error) {
    return res.status(400).json({
      message: error.details[0].message,
    });
  }

  next();
};

module.exports = {
  createProductSchema,
  validateCreateProduct,
};