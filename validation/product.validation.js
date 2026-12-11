const joi = require("joi");

const objectId = joi.string().hex().length(24);

const createProductSchema = joi.object({
  name: joi.string().trim().min(3).max(150).required(),
  description: joi.string().trim().min(20).max(2000).required(),
  price: joi.number().min(0).required(),
  priceAfterDiscount: joi.number().min(0).allow(null).optional(),
  stock: joi.number().integer().min(0).required(),
  category: objectId.required(),
  subcategory: objectId.allow(null).optional(),
  brand: joi.string().trim().max(100).optional(),

  imageCover: joi
    .string()
    .trim()
    .uri({ scheme: ["http", "https"] })
    .required(),
  images: joi
    .array()
    .items(
      joi
        .string()
        .trim()
        .uri({ scheme: ["http", "https"] }),
    )
    .max(10)
    .optional(),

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
    brand: joi.string().trim().max(100).optional(),
    imageCover: joi
      .string()
      .trim()
      .uri({ scheme: ["http", "https"] })
      .optional(),
    images: joi
      .array()
      .items(
        joi
          .string()
          .trim()
          .uri({ scheme: ["http", "https"] }),
      )
      .max(10)
      .optional(),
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
  }

  next();
};

const validateUpdateProduct = (req, res, next) => {
  const result = updateProductSchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

  next();
};

module.exports = {
  validateCreateProduct,
  validateUpdateProduct,
};
