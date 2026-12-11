const joi = require('joi');
const orderIdSchema = joi.object({
  id: joi.string().hex().length(24).required(),
});

const validateOrderId = (req, res, next) => {
  const result = orderIdSchema.validate(req.params);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

  next();
};

module.exports = { validateOrderId };