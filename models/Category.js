const mongoose = require('mongoose');
const slugify = require('slugify');

const { Schema } = mongoose;

const categorySchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [100, 'Category name cannot exceed 100 characters'],
    },

    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },

    image: {
      type: String,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

categorySchema.pre('validate', async function () {
  if (!this.isNew && !this.isModified('name')) return;

  const baseSlug = slugify(this.name || '', { lower: true, strict: true, trim: true });

  if (!baseSlug) {
    this.invalidate('slug', 'A valid slug could not be generated from the category name');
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

categorySchema.index({ slug: 1 }, { unique: true, name: 'CategorySlugUnique' });
categorySchema.index({ name: 1 }, { name: 'CategoryName' });
categorySchema.index({ isActive: 1 }, { name: 'CategoryIsActive' });

module.exports = mongoose.models.Category || mongoose.model('Category', categorySchema);