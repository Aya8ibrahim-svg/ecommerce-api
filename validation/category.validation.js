const joi = require('joi');

const createCategorySchema = joi.object({
  name: joi.string().trim().min(2).max(100).required(),
  description: joi.string().trim().max(500).allow('', null).optional(),
  image: joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).optional(),
  isActive: joi.boolean().optional(),
});

const updateCategorySchema = joi.object({
  name: joi.string().trim().min(2).max(100).optional(),
  description: joi.string().trim().max(500).allow('', null).optional(),
  image: joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).optional(),
  isActive: joi.boolean().optional(),
}).min(1);

const validateCreateCategory = (req, res, next) => {
  const result = createCategorySchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

  next();
};

const validateUpdateCategory = (req, res, next) => {
  const result = updateCategorySchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

  next();
};

module.exports = {
  validateCreateCategory,
  validateUpdateCategory,
};