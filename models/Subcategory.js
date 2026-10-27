const mongoose = require('mongoose');
const slugPlugin = require('./plugins/slugPlugin');

const subcategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subcategory name is required'],
      trim: true,
      minlength: [2, 'Subcategory name must be at least 2 characters'],
      maxlength: [100, 'Subcategory name cannot exceed 100 characters'],
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Subcategory must belong to a category'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },

    image: {
      type: String,
      trim: true,
      validate: {
        validator(value) {
          if (value == null || value === '') return true;

          try {
            const parsed = new URL(value);
            return (
              ['http:', 'https:'].includes(parsed.protocol) &&
              Boolean(parsed.hostname)
            );
          } catch {
            return false;
          }
        },
        message: 'Image must be a valid HTTP or HTTPS URL',
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

subcategorySchema.plugin(slugPlugin, { sourceField: 'name' });

subcategorySchema.pre('validate', async function validateParentCategory() {
  if (
    !this.isNew &&
    !this.isModified('category')
  ) {
    return;
  }

  if (!this.category) {
    return;
  }

  if (!mongoose.isValidObjectId(this.category)) {
    this.invalidate('category', 'Invalid category ID');
    return;
  }

  const Category = mongoose.models.Category || require('./Category');

  // Category.exists() will throw naturally if the DB is disconnected.
  // Silently skipping this check on disconnect could allow orphaned references.
  const parentExists = await Category.exists({ _id: this.category });

  if (!parentExists) {
    this.invalidate('category', 'The selected category does not exist');
  }
});

// Validate parent category reference during Query updates (findOneAndUpdate, updateOne).
subcategorySchema.pre(
  ['findOneAndUpdate', 'updateOne'],
  async function validateParentCategoryOnUpdate() {
    const update = this.getUpdate();
    if (!update) return;

    if (Array.isArray(update)) {
      const error = new Error(
        'Aggregation-pipeline updates are not supported for subcategory category validation'
      );
      error.statusCode = 400;
      throw error;
    }

    for (const [operator, payload] of Object.entries(update)) {
      if (
        operator.startsWith('$') &&
        operator !== '$set' &&
        payload &&
        typeof payload === 'object' &&
        (
          Object.prototype.hasOwnProperty.call(payload, 'category') ||
          (
            operator === '$rename' &&
            Object.values(payload).some((target) => target === 'category')
          )
        )
      ) {
        const error = new Error(
          'Subcategory category must be changed directly or through $set'
        );
        error.statusCode = 400;
        error.code = 'UNSUPPORTED_CATEGORY_UPDATE_OPERATOR';
        throw error;
      }
    }

    const newCategory =
      update.category !== undefined
        ? update.category
        : update.$set && update.$set.category;

    if (newCategory !== undefined) {
      if (!newCategory) {
        const error = new Error('Subcategory must belong to a category');
        error.statusCode = 400;
        throw error;
      }

      if (!mongoose.isValidObjectId(newCategory)) {
        const error = new Error('Invalid category ID');
        error.statusCode = 400;
        throw error;
      }

      const Category = mongoose.models.Category || require('./Category');
      const session = this.getOptions().session || null;
      const parentExists = await Category.exists({ _id: newCategory }).session(
        session
      );

      if (!parentExists) {
        const error = new Error('The selected category does not exist');
        error.statusCode = 400;
        throw error;
      }
    }
  }
);

subcategorySchema.index({ slug: 1 }, { unique: true });

subcategorySchema.index(
  { category: 1, name: 1 },
  {
    unique: true,
    collation: { locale: 'en', strength: 2 },
  }
);

subcategorySchema.index({ isActive: 1 });

// Guard document-level deletion: doc.deleteOne()
subcategorySchema.pre(
  'deleteOne',
  { document: true, query: false },
  async function guardDocumentSubcategoryDeletion() {
    const session = this.$session ? this.$session() : null;
    const Product = mongoose.models.Product || require('./Product');

    const productCount = await Product.countDocuments({
      subcategory: this._id,
    }).session(session);

    if (productCount > 0) {
      const error = new Error(
        'Cannot delete a subcategory that has products'
      );
      error.statusCode = 409;
      throw error;
    }
  }
);

// Guard query-level deletion: findOneAndDelete, deleteOne, deleteMany
subcategorySchema.pre(
  ['findOneAndDelete', 'deleteOne', 'deleteMany'],
  { document: false, query: true },
  async function guardQuerySubcategoryDeletion() {
    const filter = this.getFilter();
    const session = this.getOptions().session || null;

    const subcategoriesToDelete = await this.model
      .find(filter)
      .select('_id')
      .session(session)
      .lean();

    if (!subcategoriesToDelete.length) {
      return;
    }

    const subcategoryIds = subcategoriesToDelete.map((s) => s._id);
    const Product = mongoose.models.Product || require('./Product');

    const productCount = await Product.countDocuments({
      subcategory: { $in: subcategoryIds },
    }).session(session);

    if (productCount > 0) {
      const error = new Error(
        'Cannot delete a subcategory that has products'
      );
      error.statusCode = 409;
      throw error;
    }
  }
);

// Delete subcategory safely with guarded check and session/transaction support.
subcategorySchema.statics.deleteOneGuarded = async function (
  subcategoryId,
  options = {}
) {
  if (!mongoose.isValidObjectId(subcategoryId)) {
    const error = new Error('Invalid subcategory ID');
    error.statusCode = 400;
    throw error;
  }

  const session = options.session || null;
  const subcategory = await this.findById(subcategoryId).session(session);

  if (!subcategory) {
    const error = new Error('Subcategory not found');
    error.statusCode = 404;
    throw error;
  }

  const Product = mongoose.models.Product || require('./Product');
  const productCount = await Product.countDocuments({
    subcategory: subcategory._id,
  }).session(session);

  if (productCount > 0) {
    const error = new Error(
      'Cannot delete a subcategory that has products'
    );
    error.statusCode = 409;
    throw error;
  }

  const deletedSubcategory = await this.findOneAndDelete(
    { _id: subcategory._id },
    options
  );

  if (!deletedSubcategory) {
    const error = new Error('Subcategory not found or already deleted');
    error.statusCode = 404;
    throw error;
  }

  return deletedSubcategory;
};

module.exports =
  mongoose.models.Subcategory ||
  mongoose.model('Subcategory', subcategorySchema);
