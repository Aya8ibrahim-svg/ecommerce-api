<<<<<<< HEAD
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
=======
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
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
  }

  return next();
};

const validateUpdateProduct = (req, res, next) => {
<<<<<<< HEAD
  const { error } = updateProductSchema.validate(req.body, { abortEarly: true });
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }
  return next();
};

=======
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
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
module.exports = {
  validateCreateProduct,
  validateUpdateProduct,
};
<<<<<<< HEAD
=======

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
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
