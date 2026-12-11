const Joi = require("joi");

const strongPassword = /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/;

const addUserSchema = Joi.object({
  username: Joi.string().trim().lowercase().min(3).max(30).pattern(/^[a-z0-9_.-]+$/).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().pattern(strongPassword).required().messages({
    "string.pattern.base":
      "Password must contain at least one uppercase letter, one lowercase letter, one number and one special character.",
  }),
  phone: Joi.string().trim().optional(),
  role: Joi.string().valid("admin", "seller", "customer").optional(),
});

const updateUserSchema = Joi.object({
  username: Joi.string().trim().lowercase().min(3).max(30).pattern(/^[a-z0-9_.-]+$/),
  email: Joi.string().trim().lowercase().email(),
  phone: Joi.string().trim(),
  role: Joi.string().valid("admin", "seller", "customer"),
  isVerified: Joi.boolean(),
}).min(1);

const userIdSchema = Joi.object({
  id: Joi.string().hex().length(24).required(),
});

module.exports = { addUserSchema, updateUserSchema, userIdSchema };