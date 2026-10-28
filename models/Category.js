
const mongoose = require('mongoose');
const slugPlugin = require('./plugins/slugPlugin');

const { Schema } = mongoose;

const categorySchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [100, 'Category name cannot exceed 100 characters'],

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
          // Allow empty/null (image is optional).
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
        message: 'image must be a valid HTTP or HTTPS URL',
      },

    },

    isActive: {
      type: Boolean,

      default: true,
    },
  },
  { timestamps: true }
);

// Generate slug using the shared plugin.
categorySchema.plugin(slugPlugin, { sourceField: 'name' });

// Unique name, case-insensitive (Phones === phones).
categorySchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 }, name: 'CategoryNameUniqueCI' }
);
categorySchema.index({ slug: 1 }, { unique: true, name: 'CategorySlugUnique' });
categorySchema.index({ isActive: 1 }, { name: 'CategoryIsActive' });

// Guard document-level deletion: doc.deleteOne()
categorySchema.pre(
  'deleteOne',
  { document: true, query: false },
  async function guardDocumentCategoryDeletion() {
    const session = this.$session ? this.$session() : null;
    const Subcategory =
      mongoose.models.Subcategory || require('./Subcategory');
    const Product = mongoose.models.Product || require('./Product');

    const [subCount, prodCount] = await Promise.all([
      Subcategory.countDocuments({ category: this._id }).session(session),
      Product.countDocuments({ category: this._id }).session(session),
    ]);

    if (subCount > 0 || prodCount > 0) {
      const err = new Error(
        `Cannot delete category: it still has ${subCount} subcategory(ies) and ${prodCount} product(s).`
      );
      err.statusCode = 409;
      throw err;
    }
  }
);

// Guard query-level deletion: findOneAndDelete, deleteOne, deleteMany
categorySchema.pre(
  ['findOneAndDelete', 'deleteOne', 'deleteMany'],
  { document: false, query: true },
  async function guardQueryCategoryDeletion() {
    const filter = this.getFilter();
    const session = this.getOptions().session || null;

    const categoriesToDelete = await this.model
      .find(filter)
      .select('_id')
      .session(session)
      .lean();

    if (!categoriesToDelete.length) {
      return;
    }

    const categoryIds = categoriesToDelete.map((c) => c._id);
    const Subcategory =
      mongoose.models.Subcategory || require('./Subcategory');
    const Product = mongoose.models.Product || require('./Product');

    const [subCount, prodCount] = await Promise.all([
      Subcategory.countDocuments({
        category: { $in: categoryIds },
      }).session(session),
      Product.countDocuments({
        category: { $in: categoryIds },
      }).session(session),
    ]);

    if (subCount > 0 || prodCount > 0) {
      const err = new Error(
        `Cannot delete category: it still has ${subCount} subcategory(ies) and ${prodCount} product(s).`
      );
      err.statusCode = 409;
      throw err;
    }
  }
);

// Delete only when no subcategories or products reference this category.
// Accepts optional options (e.g. { session } for MongoDB multi-document transactions).
categorySchema.statics.deleteOneGuarded = async function (
  categoryId,
  options = {}
) {
  if (!mongoose.isValidObjectId(categoryId)) {
    const err = new Error('Invalid category ID');
    err.statusCode = 400;
    throw err;
  }

  const session = options.session || null;
  const category = await this.findById(categoryId).session(session);

  if (!category) {
    const err = new Error('Category not found');
    err.statusCode = 404;
    throw err;
  }

  const Subcategory =
    mongoose.models.Subcategory || require('./Subcategory');
  const Product = mongoose.models.Product || require('./Product');

  const [subCount, prodCount] = await Promise.all([
    Subcategory.countDocuments({ category: category._id }).session(session),
    Product.countDocuments({ category: category._id }).session(session),
  ]);

  if (subCount > 0 || prodCount > 0) {
    const err = new Error(
      `Cannot delete category: it still has ${subCount} subcategory(ies) and ${prodCount} product(s).`
    );
    err.statusCode = 409;
    throw err;
  }

  const deletedCategory = await this.findByIdAndDelete(category._id, options);

  if (!deletedCategory) {
    const err = new Error('Category not found or already deleted');
    err.statusCode = 404;
    throw err;
  }

  return deletedCategory;
};

module.exports = mongoose.models.Category || mongoose.model('Category', categorySchema);

