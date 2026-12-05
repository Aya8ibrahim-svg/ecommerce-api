const mongoose = require('mongoose');
const Product = require('../models/Product');

const MAX_SEARCH_WORDS = 5;


const SORT_FIELD_MAP = {
  createdAt: 'createdAt',
  price: 'finalPrice',
  ratingsAverage: 'ratingsAverage',
  sold: 'sold',
  name: 'name',
};

const LIST_EXCLUDED_FIELDS = { description: 0, images: 0, __v: 0 };

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toObjectIds = (ids) => ids.map((id) => new mongoose.Types.ObjectId(id));

const hasItems = (value) => Array.isArray(value) && value.length > 0;

function parseSort(sort = '-createdAt') {
  const direction = sort.startsWith('-') ? -1 : 1;
  const key = sort.replace(/^-/, '');
  const field = SORT_FIELD_MAP[key];

  if (!field) {
    throw new Error(`Unsupported sort field: ${key}`);
  }

  return { key, field, direction };
}


function buildBaseMatch(params) {
  const { q, category, subcategory, brand, tags, tagsMatch } = params;

  const match = { isActive: true };


  if (q) {
    const words = q
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, MAX_SEARCH_WORDS)
      .map((word) => ({ name: { $regex: escapeRegex(word), $options: 'i' } }));

    if (words.length) {
      match.$and = words;
    }
  }

  if (hasItems(category)) {
    match.category = { $in: toObjectIds(category) };
  }

  if (hasItems(subcategory)) {
    match.subcategory = { $in: toObjectIds(subcategory) };
  }


  if (hasItems(brand)) {
    match.brand = {
      $in: brand.map((value) => new RegExp(`^${escapeRegex(value)}$`, 'i')),
    };
  }

  if (hasItems(tags)) {
    match.tags = tagsMatch === 'all' ? { $all: tags } : { $in: tags };
  }

  return match;
}

function buildPriceMatch({ minPrice, maxPrice }) {
  const range = {};

  if (minPrice !== undefined) range.$gte = minPrice;
  if (maxPrice !== undefined) range.$lte = maxPrice;

  return Object.keys(range).length ? { finalPrice: range } : null;
}

function buildPipeline(params) {
  const page = params.page || 1;
  const limit = params.limit || 12;
  const skip = (page - 1) * limit;
  const { field, direction } = parseSort(params.sort);

  const pipeline = [
    { $match: buildBaseMatch(params) },


    {
      $addFields: {
        finalPrice: { $ifNull: ['$priceAfterDiscount', '$price'] },
      },
    },
  ];

  const priceMatch = buildPriceMatch(params);
  if (priceMatch) {
    pipeline.push({ $match: priceMatch });
  }

  pipeline.push({
    $facet: {
      items: [
        { $sort: { [field]: direction, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
        { $addFields: { id: '$_id', inStock: { $gt: ['$stock', 0] } } },
        { $project: LIST_EXCLUDED_FIELDS },
      ],
      total: [{ $count: 'count' }],
    },
  });

  return pipeline;
}

async function searchProducts(params) {
  const page = params.page || 1;
  const limit = params.limit || 12;
  const { key } = parseSort(params.sort);

  const aggregation = Product.aggregate(buildPipeline(params)).allowDiskUse(
    true
  );

  if (key === 'name') {
    aggregation.collation({ locale: 'en', strength: 2 });
  }

  const [result] = await aggregation;

  const items = result.items;
  const total = result.total[0] ? result.total[0].count : 0;
  const totalPages = Math.ceil(total / limit);

  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

module.exports = {
  searchProducts,
  buildPipeline,
  buildBaseMatch,
  buildPriceMatch,
  parseSort,
  escapeRegex,
};
