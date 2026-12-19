const Joi = require("joi");

const objectIdSchema = Joi.string().hex().length(24).required();

const validateObjectId = (id) => objectIdSchema.validate(id);

const validateOrderQuery = (query) =>
  Joi.object({
    status: Joi.string().valid(
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "returned"
    ),
    paymentStatus: Joi.string().valid("pending", "paid", "failed", "refunded"),
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string(),
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso(),
  }).validate(query, { allowUnknown: true });

const validateStatusUpdate = (body) =>
  Joi.object({
    status: Joi.string()
      .valid(
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned"
      )
      .required(),
    adminNote: Joi.string().trim().max(1000).allow("", null),
  }).validate(body);

module.exports = {
  validateObjectId,
  validateOrderQuery,
  validateStatusUpdate,
};
