const Joi = require('joi');

const productId = Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
        'string.pattern.base': 'productId must be a valid id',
        'any.required': 'productId is required',
        'string.base': 'productId must be a string',
        'string.empty': 'productId is required',
    });

const quantity = Joi.number()
    .integer()
    .min(1)
    .max(99)
    .required()
    .messages({
        'number.base': 'quantity must be a number',
        'number.integer': 'quantity must be a whole number',
        'number.min': 'quantity must be at least 1',
        'number.max': 'quantity cannot exceed 99',
        'any.required': 'quantity is required',
    });

// POST /carts/items  and  PATCH /carts/items
const itemBody = Joi.object({ productId, quantity });

// DELETE /carts/items/:productId
const itemParams = Joi.object({ productId });

module.exports = { itemBody, itemParams };