const joi = require('joi');

const objectId = joi.string().hex().length(24);

const createSubCategorySchema = joi.object({
  name: joi.string().trim().min(2).max(100).required(),
  category: objectId.required(),
  description: joi.string().trim().max(500).allow('').optional(),
  image: joi.string().trim().optional(),
  isActive: joi.boolean().optional(),
});

const updateSubCategorySchema = joi.object({
  name: joi.string().trim().min(2).max(100).optional(),
  category: objectId.optional(),
  description: joi.string().trim().max(500).allow('').optional(),
  image: joi.string().trim().optional(),
  isActive: joi.boolean().optional(),
}).min(1);

const validateCreateSubCategory = (req, res, next) => {
  const result = createSubCategorySchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

  next();
};

const validateUpdateSubCategory = (req, res, next) => {
  const result = updateSubCategorySchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

  next();
};

module.exports = {
  validateCreateSubCategory,
  validateUpdateSubCategory,
};