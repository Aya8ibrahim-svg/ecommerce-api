const mongoose = require('mongoose');

const ALLOWED_SORTS = new Set([
  'price_asc',
  'price_desc',
  'newest',
  'oldest',
  'rating',
  'best_selling',
]);

const validateProductSearchQuery = (req, res, next) => {
  const { category, subcategory, minPrice, maxPrice, page, limit, sort, inStock } = req.query;

  if (category && !mongoose.isValidObjectId(category)) {
    return res.status(400).json({ error: 'Invalid category ID' });
  }

  if (subcategory && !mongoose.isValidObjectId(subcategory)) {
    return res.status(400).json({ error: 'Invalid subcategory ID' });
  }

  if (minPrice !== undefined && minPrice !== '' && (Number.isNaN(Number(minPrice)) || Number(minPrice) < 0)) {
    return res.status(400).json({ error: 'minPrice must be a non-negative number' });
  }

  if (maxPrice !== undefined && maxPrice !== '' && (Number.isNaN(Number(maxPrice)) || Number(maxPrice) < 0)) {
    return res.status(400).json({ error: 'maxPrice must be a non-negative number' });
  }

  if (
    minPrice !== undefined &&
    minPrice !== '' &&
    maxPrice !== undefined &&
    maxPrice !== '' &&
    Number(minPrice) > Number(maxPrice)
  ) {
    return res.status(400).json({ error: 'minPrice cannot be greater than maxPrice' });
  }

  if (page !== undefined && (!Number.isInteger(Number(page)) || Number(page) < 1)) {
    return res.status(400).json({ error: 'page must be a positive integer' });
  }

  if (limit !== undefined && (!Number.isInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 100)) {
    return res.status(400).json({ error: 'limit must be an integer between 1 and 100' });
  }

  if (sort && !ALLOWED_SORTS.has(sort)) {
    return res.status(400).json({ error: `Invalid sort option. Allowed: ${[...ALLOWED_SORTS].join(', ')}` });
  }

  if (inStock !== undefined && inStock !== '' && !['true', 'false'].includes(String(inStock))) {
    return res.status(400).json({ error: 'inStock must be true or false' });
  }

  return next();
};

module.exports = {
  validateProductSearchQuery,
};
