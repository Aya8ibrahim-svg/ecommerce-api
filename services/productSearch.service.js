const mongoose = require('mongoose');
const Product = require('../models/Product');

const SORT_OPTIONS = {
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  rating: { ratingsAverage: -1, ratingsQuantity: -1 },
  best_selling: { sold: -1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildProductFilter = (query = {}) => {
  const filter = {};

  const keyword = (query.keyword || query.search || '').trim();
  if (keyword) {
    const regex = new RegExp(escapeRegex(keyword), 'i');
    filter.$or = [
      { name: regex },
      { description: regex },
      { brand: regex },
    ];
  }

  if (query.category && mongoose.isValidObjectId(query.category)) {
    filter.category = query.category;
  }

  if (query.subcategory && mongoose.isValidObjectId(query.subcategory)) {
    filter.subcategory = query.subcategory;
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined && query.minPrice !== '') {
      filter.price.$gte = Number(query.minPrice);
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filter.price.$lte = Number(query.maxPrice);
    }
    if (Object.keys(filter.price).length === 0) {
      delete filter.price;
    }
  }

  if (query.inStock !== undefined && query.inStock !== '') {
    const inStockBool = query.inStock === true || query.inStock === 'true';
    filter.stock = inStockBool ? { $gt: 0 } : { $lte: 0 };
  }

  return filter;
};

const searchProducts = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const filter = buildProductFilter(query);
  const sort = SORT_OPTIONS[query.sort] || { createdAt: -1 };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

module.exports = {
  buildProductFilter,
  searchProducts,
};
