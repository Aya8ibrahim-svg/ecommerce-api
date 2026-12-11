const Joi = require("joi");

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const createProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200).required(),
  description: Joi.string().trim().min(20).max(2000).required(),
  price: Joi.number().min(0).required(),
  priceAfterDiscount: Joi.number().min(0).less(Joi.ref("price")).allow(null),
  stock: Joi.number().integer().min(0).required(),
  category: Joi.string().pattern(objectIdPattern).required(),
  subcategory: Joi.string().pattern(objectIdPattern).allow(null, ""),
  imageCover: Joi.string().uri({ scheme: ["http", "https"] }).required(),
  images: Joi.array().items(Joi.string().uri({ scheme: ["http", "https"] })),
  brand: Joi.string().trim().max(100).allow("", null),
  isActive: Joi.boolean(),
  isFeatured: Joi.boolean(),
});

const updateProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200),
  description: Joi.string().trim().min(20).max(2000),
  price: Joi.number().min(0),
  priceAfterDiscount: Joi.number().min(0).allow(null),
  stock: Joi.number().integer().min(0),
  category: Joi.string().pattern(objectIdPattern),
  subcategory: Joi.string().pattern(objectIdPattern).allow(null, ""),
  imageCover: Joi.string().uri({ scheme: ["http", "https"] }),
  images: Joi.array().items(Joi.string().uri({ scheme: ["http", "https"] })),
  brand: Joi.string().trim().max(100).allow("", null),
  isActive: Joi.boolean(),
  isFeatured: Joi.boolean(),
}).min(1);

const validateCreateProduct = (req, res, next) => {
  const { error } = createProductSchema.validate(req.body, { abortEarly: true });
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }
  return next();
};

const validateUpdateProduct = (req, res, next) => {
  const { error } = updateProductSchema.validate(req.body, { abortEarly: true });
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }
  return next();
};

module.exports = {
  validateCreateProduct,
  validateUpdateProduct,
};
