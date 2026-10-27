const mongoose = require('mongoose');
const slugify = require('slugify');

const { Schema } = mongoose;

const reviewSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Review must belong to a user'],
    },

    rating: {
      type: Number,
      required: [true, 'Review must have a rating'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating must be at most 5'],
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be an integer from 1 to 5',
      },
    },

    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
  },
  { timestamps: true }
);

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [3, 'Product name must be at least 3 characters'],
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },

    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },

    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
      validate: {
        validator: Number.isFinite,
        message: 'Price must be a valid number',
      },
    },

    priceAfterDiscount: {
      type: Number,
      min: [0, 'Discount price cannot be negative'],
      validate: {
        validator: function (value) {
          if (value == null) return true;
          return Number.isFinite(value) && Number.isFinite(this.price) && value < this.price;
        },
        message: 'Discount price must be less than the original price',
      },
    },

    stock: {
      type: Number,
      required: [true, 'Product stock is required'],
      default: 0,
      min: [0, 'Stock cannot be negative'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'Stock must be a non-negative integer',
      },
    },

    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product must belong to a category'],
    },

    subcategory: {
      type: Schema.Types.ObjectId,
      ref: 'Subcategory',
    },

    brand: {
      type: String,
      trim: true,
    },

    imageCover: {
      type: String,
      required: [true, 'Product must have a cover image'],
      trim: true,
    },

    images: {
      type: [{ type: String, trim: true }],
      default: [],
    },

    reviews: {
      type: [reviewSchema],
      default: [],
    },

    ratingsAverage: {
      type: Number,
      default: 0,
      min: [0, 'Rating cannot be below 0'],
      max: [5, 'Rating cannot exceed 5'],
    },

    ratingsQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Rating quantity cannot be negative'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'Rating quantity must be a non-negative integer',
      },
    },

    sold: {
      type: Number,
      default: 0,
      min: [0, 'Sold quantity cannot be negative'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'Sold quantity must be a non-negative integer',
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

productSchema.pre('validate', async function () {
  if (!this.isNew && !this.isModified('name')) return;

  const baseSlug = slugify(this.name || '', { lower: true, strict: true, trim: true });

  if (!baseSlug) {
    this.invalidate('slug', 'A valid slug could not be generated from the product name');
    return;
  }

  let candidateSlug = baseSlug;
  let suffix = 1;

  while (await this.constructor.exists({ slug: candidateSlug, _id: { $ne: this._id } })) {
    suffix += 1;
    candidateSlug = `${baseSlug}-${suffix}`;
  }

  this.slug = candidateSlug;
});

productSchema.methods.calcAverageRating = function () {
  const reviews = this.reviews || [];
  const ratingsQuantity = reviews.length;

  this.ratingsQuantity = ratingsQuantity;

  if (ratingsQuantity === 0) {
    this.ratingsAverage = 0;
    return 0;
  }

  const totalRating = reviews.reduce((total, review) => total + review.rating, 0);
  this.ratingsAverage = Number((totalRating / ratingsQuantity).toFixed(1));

  return this.ratingsAverage;
};

productSchema.virtual('inStock').get(function () {
  return this.stock > 0;
});

productSchema.pre('save', function () {
  if (this.isNew || this.isModified('reviews')) {
    this.calcAverageRating();
  }
});

productSchema.index({ slug: 1 }, { unique: true, name: 'ProductSlugUnique' });
productSchema.index({ category: 1, price: 1 }, { name: 'ProductCategoryPrice' });
productSchema.index({ subcategory: 1 }, { name: 'ProductSubcategory' });
productSchema.index({ ratingsAverage: -1 }, { name: 'ProductRatingsAverage' });
productSchema.index({ isActive: 1, createdAt: -1 }, { name: 'ProductActiveCreatedAt' });
productSchema.index({ price: 1 }, { name: 'ProductPrice' });
productSchema.index(
  { name: 'text', description: 'text' },
  { weights: { name: 5, description: 1 }, name: 'ProductTextSearch' }
);

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);
