const mongoose = require('mongoose');
const slugify = require('slugify');

const { Schema } = mongoose;

const subcategorySchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Subcategory name is required'],
      trim: true,
      minlength: [2, 'Subcategory name must be at least 2 characters'],
      maxlength: [100, 'Subcategory name cannot exceed 100 characters'],
    },

    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },

    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Subcategory must belong to a category'],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

subcategorySchema.pre('validate', async function () {
  if (!this.isNew && !this.isModified('name')) return;

  const baseSlug = slugify(this.name || '', { lower: true, strict: true, trim: true });

  if (!baseSlug) {
    this.invalidate('slug', 'A valid slug could not be generated from the subcategory name');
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

subcategorySchema.index({ slug: 1 }, { unique: true, name: 'SubcategorySlugUnique' });
subcategorySchema.index({ category: 1 }, { name: 'SubcategoryCategory' });
subcategorySchema.index({ category: 1, name: 1 }, { name: 'SubcategoryCategoryName' });
subcategorySchema.index({ isActive: 1 }, { name: 'SubcategoryIsActive' });

module.exports = mongoose.models.Subcategory || mongoose.model('Subcategory', subcategorySchema);