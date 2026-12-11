const Joi = require("joi");

const adminPaginationSchema =
 Joi.object({
     page: 
 Joi.number().integer().min(1).optional(),
     limit:
 Joi.number().integer().min(1).max(100).optional(),
});

module.exports = { adminPaginationSchema };