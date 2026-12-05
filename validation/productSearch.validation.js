const joi = require('joi');
const AppError = require('../utils/appError');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;
const MAX_LIST_ITEMS = 20;


const SORT_OPTIONS = [
  'createdAt',
  '-createdAt',
  'price',
  '-price',
  'ratingsAverage',
  '-ratingsAverage',
  'sold',
  '-sold',
  'name',
  '-name',
];

const objectId = joi.string().hex().length(24);


const list = (itemSchema) =>
  joi.any().custom((value, helpers) => {
    const raw = Array.isArray(value) ? value : [value];

    const items = [
      ...new Set(
        raw
          .flatMap((entry) => String(entry).split(','))
          .map((entry) => entry.trim())
          .filter(Boolean)
      ),
    ];

    if (items.length > MAX_LIST_ITEMS) {
      return helpers.message(
        `{{#label}} cannot contain more than ${MAX_LIST_ITEMS} values`
      );
    }

    const { error, value: validated } = joi
      .array()
      .items(itemSchema)
      .validate(items);

    if (error) {
      return helpers.message('{{#label}} contains an invalid value');
    }

    return validated;
  });

const searchQuerySchema = joi.object({
  // Search by name.
  q: joi.string().trim().max(100).allow('').optional(),

  // Filters (all optional, all combinable).
  category: list(objectId).optional(),
  subcategory: list(objectId).optional(),
  brand: list(joi.string().max(100)).optional(),
  tags: list(joi.string().lowercase().max(30)).optional(),
  tagsMatch: joi.string().valid('any', 'all').default('any'),

  minPrice: joi.number().min(0).optional(),
  maxPrice: joi
    .number()
    .min(0)
    .when('minPrice', {
      is: joi.exist(),
      then: joi
        .number()
        .min(joi.ref('minPrice'))
        .messages({
          'number.min':
            '"maxPrice" must be greater than or equal to "minPrice"',
        }),
    })
    .optional(),

  // Sorting + pagination.
  sort: joi
    .string()
    .valid(...SORT_OPTIONS)
    .default('-createdAt'),
  page: joi.number().integer().min(1).default(DEFAULT_PAGE),
  limit: joi.number().integer().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

const validateSearchQuery = (req, res, next) => {
  const { error, value } = searchQuerySchema.validate(req.query, {
    abortEarly: false,
    convert: true,
    stripUnknown: true,
  });

  if (error) {
    const message = error.details.map((detail) => detail.message).join('; ');
    return next(new AppError(message, 400, 'fail'));
  }


  req.searchParams = value;
  return next();
};

module.exports = {
  validateSearchQuery,
  searchQuerySchema,
  SORT_OPTIONS,
  DEFAULT_LIMIT,
  MAX_LIMIT,
};
