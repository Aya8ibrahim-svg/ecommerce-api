const joi = require('joi');

const objectId = joi.string().hex().length(24);
const httpUrl = joi
  .string()
  .trim()
  .uri({ scheme: ['http', 'https'] });

const createProductSchema = joi.object({
  name: joi.string().trim().min(3).max(150).required(),
  description: joi.string().trim().min(20).max(2000).required(),
  price: joi.number().min(0).required(),
  priceAfterDiscount: joi
    .number()
    .min(0)
    .less(joi.ref('price'))
    .allow(null)
    .optional(),
  stock: joi.number().integer().min(0).optional(),
  category: objectId.required(),
  subcategory: objectId.allow(null).optional(),
  brand: joi.string().trim().max(100).allow('', null).optional(),
  imageCover: httpUrl.optional(),
  images: joi.array().items(httpUrl).max(10).optional(),
  isActive: joi.boolean().optional(),
  isFeatured: joi.boolean().optional(),
});

const updateProductSchema = joi
  .object({
    name: joi.string().trim().min(3).max(150).optional(),
    description: joi.string().trim().min(20).max(2000).optional(),
    price: joi.number().min(0).optional(),
    priceAfterDiscount: joi.number().min(0).allow(null).optional(),
    stock: joi.number().integer().min(0).optional(),
    category: objectId.optional(),
    subcategory: objectId.allow(null).optional(),
    brand: joi.string().trim().max(100).allow('', null).optional(),
    imageCover: httpUrl.optional(),
    images: joi.array().items(httpUrl).max(10).optional(),
    isActive: joi.boolean().optional(),
    isFeatured: joi.boolean().optional(),
  })
  .min(1);

const validateCreateProduct = (req, res, next) => {
  const result = createProductSchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
 feat/testing-endpoint-modification
  }

  return next();
};

const validateUpdateProduct = (req, res, next) => {
  const result = updateProductSchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });

 dev
  }

  return next();
};

 feat/testing-endpoint-modification
module.exports = {
  validateCreateProduct,
  validateUpdateProduct,
};

const validateUpdateProduct = (req, res, next) => {
  const result = updateProductSchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

  return next();
};

module.exports = {
  validateCreateProduct,
  validateUpdateProduct,
};
 dev
