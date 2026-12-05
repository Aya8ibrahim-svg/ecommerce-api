const mongoose = require('mongoose');
const slugPlugin = require('./plugins/slugPlugin');

const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;

function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }

  try {
    const parsed = new URL(value);

    return (
      ['http:', 'https:'].includes(parsed.protocol) &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [3, 'Product name must be at least 3 characters'],
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },

    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      minlength: [
        20,
        'Product description must be at least 20 characters',
      ],
      maxlength: [
        2000,
        'Product description cannot exceed 2000 characters',
      ],
    },

    // DESIGN NOTE â€” Price representation:
    // Stored as a non-negative finite float (e.g. 199.99 EGP).
    // If you later switch to integer minor units (piastres, e.g. 19999),
    // change the validator to Number.isSafeInteger, update Cart and Order
    // models accordingly, and migrate any existing data.
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
      validate: {
        validator(value) {
          return Number.isFinite(value) && value >= 0;
        },
        message: 'Price must be a non-negative number',
      },
    },

    priceAfterDiscount: {
      type: Number,
      default: null,
      validate: {
        validator(value) {
          return (
            value == null ||
            (Number.isFinite(value) && value >= 0)
          );
        },
        message:
          'Discounted price must be null or a non-negative number',
      },
    },

    stock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Stock cannot be negative'],
      validate: {
        validator(value) {
          return Number.isSafeInteger(value) && value >= 0;
        },
        message: 'Stock must be a non-negative safe integer',
      },
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product must belong to a category'],
    },

    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subcategory',
      default: null,
    },

    brand: {
      type: String,
      trim: true,
      maxlength: [100, 'Brand cannot exceed 100 characters'],
    },

    // Free-form labels used for filtering (e.g. "wireless", "gaming").
    // Stored lowercase + trimmed + de-duplicated so that filtering is an exact,
    // index-friendly match instead of a regex scan.
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, 'A tag cannot be empty'],
          maxlength: [30, 'Each tag cannot exceed 30 characters'],
        },
      ],
      default: [],
      set(values) {
        if (!Array.isArray(values)) return values;

        const normalized = values.map((value) =>
          typeof value === 'string' ? value.trim().toLowerCase() : value
        );

        return [...new Set(normalized)];
      },
      validate: {
        validator(tags) {
          return Array.isArray(tags) && tags.length <= 20;
        },
        message: 'A product cannot have more than 20 tags',
      },
    },

    imageCover: {
      type: String,
      required: [true, 'Product cover image is required'],
      trim: true,
      validate: {
        validator: isValidHttpUrl,
        message: 'Cover image must be a valid HTTP or HTTPS URL',
      },
    },

    images: {
      type: [
        {
          type: String,
          trim: true,
          validate: {
            validator: isValidHttpUrl,
            message: 'Each product image must be a valid HTTP or HTTPS URL',
          },
        },
      ],
      default: [],
      validate: {
        validator(images) {
          return Array.isArray(images) && images.length <= 10;
        },
        message: 'A product cannot have more than 10 images',
      },
    },

    ratingsAverage: {
      type: Number,
      default: 0,
      min: [0, 'Average rating cannot be below 0'],
      max: [5, 'Average rating cannot exceed 5'],
      validate: {
        validator(value) {
          return Number.isFinite(value);
        },
        message: 'Average rating must be a finite number',
      },
    },

    ratingsQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Ratings quantity cannot be negative'],
      validate: {
        validator(value) {
          return Number.isSafeInteger(value) && value >= 0;
        },
        message: 'Ratings quantity must be a non-negative safe integer',
      },
    },

    sold: {
      type: Number,
      default: 0,
      min: [0, 'Sold quantity cannot be negative'],
      validate: {
        validator(value) {
          return Number.isSafeInteger(value) && value >= 0;
        },
        message: 'Sold quantity must be a non-negative safe integer',
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Generate a slug from the product name.
productSchema.plugin(slugPlugin, { sourceField: 'name' });

// Discount must be lower than the original price.
productSchema.pre('validate', function validateDiscount() {
  if (
    this.priceAfterDiscount != null &&
    Number.isFinite(this.price) &&
    Number.isFinite(this.priceAfterDiscount) &&
    this.priceAfterDiscount >= this.price
  ) {
    this.invalidate(
      'priceAfterDiscount',
      'Discounted price must be lower than the original price'
    );
  }
});

// Protect accounting and rating fields from direct modification on document saves.
productSchema.pre('validate', function protectAccountingAndRatingFields() {
  if (!this.isNew) {
    if (this.isModified('sold') && !this._allowAccountingUpdate) {
      this.invalidate(
        'sold',
        'Field "sold" cannot be modified directly. Use atomic stock deduction.'
      );
    }

    if (
      (this.isModified('ratingsAverage') ||
        this.isModified('ratingsQuantity')) &&
      !this._allowRatingUpdate
    ) {
      this.invalidate(
        'ratingsAverage',
        'Rating fields cannot be modified directly. Ratings are calculated automatically from reviews.'
      );
    }
  }
});

// Validate category and subcategory references when relevant fields change on a document.
productSchema.pre('validate', async function validateCategoryReferences() {
  const categoryChanged =
    this.isNew || this.isModified('category');

  const subcategoryChanged =
    this.isNew ||
    this.isModified('subcategory') ||
    this.isModified('category');

  if (!categoryChanged && !subcategoryChanged) {
    return;
  }

  if (this.category && !mongoose.isValidObjectId(this.category)) {
    this.invalidate('category', 'Invalid category ID');
    return;
  }

  if (this.subcategory && !mongoose.isValidObjectId(this.subcategory)) {
    this.invalidate('subcategory', 'Invalid subcategory ID');
    return;
  }

  const Category = mongoose.models.Category || require('./Category');
  const Subcategory = mongoose.models.Subcategory || require('./Subcategory');

  if (categoryChanged && this.category) {
    const categoryExists = await Category.exists({
      _id: this.category,
    });

    if (!categoryExists) {
      this.invalidate('category', 'The selected category does not exist');
      return;
    }
  }

  if (this.subcategory) {
    const subcategoryDoc = await Subcategory.findById(this.subcategory)
      .select('_id category')
      .lean();

    if (!subcategoryDoc) {
      this.invalidate(
        'subcategory',
        'The selected subcategory does not exist'
      );
      return;
    }

    if (
      this.category &&
      String(subcategoryDoc.category) !== String(this.category)
    ) {
      this.invalidate(
        'subcategory',
        'The selected subcategory does not belong to this category'
      );
    }
  }
});

// Helper to check if any update operator modifies a protected field.
function touchesFieldOutsideSet(update, fieldName) {
  if (!update || typeof update !== 'object' || Array.isArray(update)) {
    return false;
  }

  for (const [operator, payload] of Object.entries(update)) {
    if (!operator.startsWith('$') || operator === '$set') {
      continue;
    }

    if (!payload || typeof payload !== 'object') {
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(payload, fieldName)) {
      return true;
    }

    if (
      operator === '$rename' &&
      Object.values(payload).some((target) => target === fieldName)
    ) {
      return true;
    }
  }

  return false;
}

function touchesField(update, fieldName) {
  if (!update || typeof update !== 'object') return false;

  // Direct property on update object
  if (update[fieldName] !== undefined) return true;

  // Check across all standard MongoDB update operators
  const operators = [
    '$set',
    '$inc',
    '$unset',
    '$mul',
    '$min',
    '$max',
    '$rename',
    '$setOnInsert',
  ];

  for (const op of operators) {
    if (update[op] && typeof update[op] === 'object') {
      if (update[op][fieldName] !== undefined) return true;

      // In $rename, the target field could be the old key or the new value
      if (op === '$rename') {
        for (const key of Object.keys(update[op])) {
          if (key === fieldName || update[op][key] === fieldName) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

// Protect accounting/rating fields and validate relationships on Query updates (findOneAndUpdate, updateOne).
productSchema.pre(
  ['findOneAndUpdate', 'updateOne'],
  async function validateQueryUpdates() {
    const update = this.getUpdate();
    if (!update) return;

    // Explicitly reject aggregation pipeline updates to prevent bypass
    if (Array.isArray(update)) {
      const error = new Error('Aggregation pipeline updates are not supported.');
      error.statusCode = 400;
      throw error;
    }

    const options = this.getOptions() || {};
    const session = options.session || null;

    for (const field of [
      'price',
      'priceAfterDiscount',
      'category',
      'subcategory',
    ]) {
      if (touchesFieldOutsideSet(update, field)) {
        const error = new Error(
          "Field '" + field +
          "' must be changed directly or through $set; this update operator is not supported."
        );
        error.statusCode = 400;
        error.code = 'UNSUPPORTED_FIELD_UPDATE_OPERATOR';
        throw error;
      }
    }

    // 1. Protect accounting fields (sold) against all update operators
    if (touchesField(update, 'sold') && !options._allowAccountingUpdate) {
      const error = new Error(
        'Field "sold" cannot be modified directly. Use atomic stock deduction.'
      );
      error.statusCode = 400;
      throw error;
    }

    // 2. Protect ratings fields against all update operators
    const touchesRatings =
      touchesField(update, 'ratingsAverage') ||
      touchesField(update, 'ratingsQuantity');

    if (touchesRatings && !options._allowRatingUpdate) {
      const error = new Error(
        'Rating fields cannot be modified directly. Ratings are calculated automatically from reviews.'
      );
      error.statusCode = 400;
      throw error;
    }

    // Lazy loader for current document to inspect existing fields when partial update is applied
    let currentDoc = null;
    const fetchCurrentDoc = async () => {
      if (!currentDoc) {
        currentDoc = await this.model
          .findOne(this.getFilter())
          .select('category subcategory price priceAfterDiscount')
          .session(session)
          .lean();
      }
      return currentDoc;
    };

    // 3. Validate category & subcategory references (including existing references)
    const newCategory =
      update.category !== undefined
        ? update.category
        : update.$set && update.$set.category;

    const newSubcategory =
      update.subcategory !== undefined
        ? update.subcategory
        : update.$set && update.$set.subcategory;

    if (newCategory !== undefined || newSubcategory !== undefined) {
      const Category = mongoose.models.Category || require('./Category');
      const Subcategory =
        mongoose.models.Subcategory || require('./Subcategory');

      // Determine effective parent category
      let effectiveCategory = newCategory;
      if (effectiveCategory === undefined) {
        const doc = await fetchCurrentDoc();
        if (doc) effectiveCategory = doc.category;
      }

      if (newCategory !== undefined) {
        if (!newCategory) {
          const error = new Error('Product must belong to a category');
          error.statusCode = 400;
          throw error;
        }

        if (!mongoose.isValidObjectId(newCategory)) {
          const error = new Error('Invalid category ID');
          error.statusCode = 400;
          throw error;
        }

        const categoryExists = await Category.exists({
          _id: newCategory,
        }).session(session);

        if (!categoryExists) {
          const error = new Error('The selected category does not exist');
          error.statusCode = 400;
          throw error;
        }
      }

      // Determine effective subcategory (new if specified, or existing from document)
      let effectiveSubcategory = newSubcategory;
      if (effectiveSubcategory === undefined) {
        const doc = await fetchCurrentDoc();
        if (doc) effectiveSubcategory = doc.subcategory;
      }

      if (effectiveSubcategory !== undefined && effectiveSubcategory !== null) {
        if (!mongoose.isValidObjectId(effectiveSubcategory)) {
          const error = new Error('Invalid subcategory ID');
          error.statusCode = 400;
          throw error;
        }

        const subcategoryDoc = await Subcategory.findById(effectiveSubcategory)
          .select('_id category')
          .session(session)
          .lean();

        if (!subcategoryDoc) {
          const error = new Error('The selected subcategory does not exist');
          error.statusCode = 400;
          throw error;
        }

        if (
          effectiveCategory &&
          String(subcategoryDoc.category) !== String(effectiveCategory)
        ) {
          const error = new Error(
            'The selected subcategory does not belong to this category'
          );
          error.statusCode = 400;
          throw error;
        }
      }
    }

    // 4. Validate price and discount using final effective values
    const newPrice =
      update.price !== undefined
        ? update.price
        : update.$set && update.$set.price;

    const newDiscount =
      update.priceAfterDiscount !== undefined
        ? update.priceAfterDiscount
        : update.$set && update.$set.priceAfterDiscount;

    if (newPrice !== undefined || newDiscount !== undefined) {
      let effectivePrice = newPrice;
      if (effectivePrice === undefined) {
        const doc = await fetchCurrentDoc();
        if (doc) effectivePrice = doc.price;
      }

      let effectiveDiscount = newDiscount;
      if (effectiveDiscount === undefined) {
        const doc = await fetchCurrentDoc();
        if (doc) effectiveDiscount = doc.priceAfterDiscount;
      }

      if (
        effectivePrice !== undefined &&
        (!Number.isFinite(effectivePrice) || effectivePrice < 0)
      ) {
        const error = new Error('Price must be a non-negative number');
        error.statusCode = 400;
        throw error;
      }

      if (effectiveDiscount != null) {
        if (!Number.isFinite(effectiveDiscount) || effectiveDiscount < 0) {
          const error = new Error(
            'Discounted price must be null or a non-negative number'
          );
          error.statusCode = 400;
          throw error;
        }

        if (
          effectivePrice !== undefined &&
          effectiveDiscount >= effectivePrice
        ) {
          const error = new Error(
            'Discounted price must be lower than the original price'
          );
          error.statusCode = 400;
          throw error;
        }
      }
    }
  }
);

// Virtual property: whether the product has stock.
productSchema.virtual('inStock').get(function inStock() {
  return this.stock > 0;
});

// Virtual populate for reviews (keeps reviews separate from Product document).
productSchema.virtual('reviews', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'product',
});

// Atomically deduct stock and increment sold quantity.
// Returns the updated product, or null if the operation cannot be applied.
productSchema.statics.deductStock = async function (
  productId,
  quantity
) {
  if (!mongoose.isValidObjectId(productId)) {
    const error = new Error('Invalid product ID');
    error.statusCode = 400;
    throw error;
  }

  if (
    !Number.isSafeInteger(quantity) ||
    quantity <= 0
  ) {
    const error = new Error(
      'Quantity must be a positive safe integer'
    );
    error.statusCode = 400;
    throw error;
  }

  const updatedProduct = await this.findOneAndUpdate(
    {
      _id: productId,
      isActive: true,
      stock: { $gte: quantity },
      sold: { $lte: MAX_SAFE_INTEGER - quantity },
    },
    {
      $inc: {
        stock: -quantity,
        sold: quantity,
      },
    },
    {
      new: true,
      runValidators: true,
      _allowAccountingUpdate: true,
    }
  );

  return updatedProduct;
};

// Atomically update product ratings safely from Review aggregation.
productSchema.statics.updateProductRatings = async function (
  productId,
  ratingsAverage,
  ratingsQuantity,
  options = {}
) {
  if (!mongoose.isValidObjectId(productId)) {
    const error = new Error('Invalid product ID');
    error.statusCode = 400;
    throw error;
  }

  if (
    !Number.isFinite(ratingsAverage) ||
    ratingsAverage < 0 ||
    ratingsAverage > 5
  ) {
    const error = new Error(
      'ratingsAverage must be a finite number between 0 and 5'
    );
    error.statusCode = 400;
    throw error;
  }

  if (
    !Number.isSafeInteger(ratingsQuantity) ||
    ratingsQuantity < 0
  ) {
    const error = new Error(
      'ratingsQuantity must be a non-negative safe integer'
    );
    error.statusCode = 400;
    throw error;
  }

  return this.findByIdAndUpdate(
    productId,
    {
      ratingsAverage,
      ratingsQuantity,
    },
    {
      ...options,
      new: true,
      runValidators: true,
      _allowRatingUpdate: true,
    }
  );
};

// Indexes.
productSchema.index({ slug: 1 }, { unique: true });

productSchema.index({ category: 1, price: 1 });
productSchema.index({ subcategory: 1 });
productSchema.index({ ratingsAverage: -1 });
productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ price: 1 });

// Search & filtering indexes (see services/productSearch.service.js).
productSchema.index({ tags: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ isActive: 1, category: 1, createdAt: -1 });

productSchema.index(
  { name: 'text', description: 'text' },
  {
    weights: {
      name: 5,
      description: 1,
    },
    default_language: 'none',
  }
);

module.exports =
  mongoose.models.Product ||
  mongoose.model('Product', productSchema);
