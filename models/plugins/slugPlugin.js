const slugify = require('slugify');

const MAX_RETRIES = 10;

function slugPlugin(schema, options = {}) {
  const sourceField = options.sourceField || 'name';

  if (!schema.path('slug')) {
    schema.add({
      slug: {
        type: String,
        lowercase: true,
        trim: true,
        required: [true, 'Slug is required'],
        immutable: true,
      },
    });
  }

  function normalizeSlug(value) {
    if (typeof value !== 'string') {
      return '';
    }

    // 1. Strip Arabic diacritics (tashkeel: \u064B-\u065F\u0670)
    let cleaned = value.replace(/[\u064B-\u065F\u0670]/g, '').trim();
    if (!cleaned) return '';

    // Remove excessive symbols/punctuations that might turn into odd slugs
    cleaned = cleaned.replace(/[*+~.()'"!:@#%^&?<>={}[\]|\\]/g, ' ').trim();

    // 2. Transliterate using slugify
    let result = slugify(cleaned, {
      lower: true,
      strict: true,
      trim: true,
    });

    // 3. Fallback to Unicode characters if slugify stripped everything
    // (allows Arabic, multilingual letters and numbers)
    if (!result) {
      result = cleaned
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '');
    }

    return result;
  }

  async function slugExists(Model, slug, documentId) {
    const filter = { slug };

    if (documentId) {
      filter._id = { $ne: documentId };
    }

    // Model.exists() will throw naturally if the DB is disconnected.
    // Failing loudly here ensures we don't accidentally bypass uniqueness checks.
    return Boolean(await Model.exists(filter));
  }

  async function resolveUniqueSlug(Model, baseSlug, documentId) {
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      const candidate =
        attempt === 0 ? baseSlug : `${baseSlug}-${attempt + 1}`;

      if (!(await slugExists(Model, candidate, documentId))) {
        return candidate;
      }
    }

    const timestampCandidate = `${baseSlug}-${Date.now()}`;

    if (!(await slugExists(Model, timestampCandidate, documentId))) {
      return timestampCandidate;
    }

    throw new Error(
      `Unable to generate a unique slug for "${baseSlug}".`
    );
  }

  schema.pre('validate', async function generateSlug() {
    // Do not regenerate the slug of an existing document.
    if (!this.isNew) {
      return;
    }

    const manuallyProvidedSlug =
      typeof this.slug === 'string' && this.slug.trim().length > 0;

    let finalSlug;

    if (manuallyProvidedSlug) {
      finalSlug = normalizeSlug(this.slug);
    } else {
      const sourceValue = this.get(sourceField);

      if (typeof sourceValue !== 'string' || !sourceValue.trim()) {
        this.invalidate(
          'slug',
          `Cannot generate a slug: "${sourceField}" is required.`
        );
        return;
      }

      const baseSlug = normalizeSlug(sourceValue);

      if (!baseSlug) {
        this.invalidate(
          'slug',
          'Unable to generate a slug from this value. Provide a valid manual slug.'
        );
        return;
      }

      finalSlug = await resolveUniqueSlug(
        this.constructor,
        baseSlug,
        this._id
      );
    }

    if (!finalSlug) {
      this.invalidate(
        'slug',
        'Slug must contain supported characters.'
      );
      return;
    }

    this.slug = finalSlug;

    // Pre-check improves user feedback before hitting unique index.
    const exists = await slugExists(
      this.constructor,
      finalSlug,
      this._id
    );

    if (exists) {
      this.invalidate('slug', 'This slug is already in use.');
    }
  });

  // Ultimate safety against concurrent race conditions:
  // Catch MongoDB unique index collision (E11000/E11001) on slug across save and insertMany.
  function handleSlugDuplicateError(error, next) {
    if (error && (error.code === 11000 || error.code === 11001)) {
      const isSlugConflict =
        (error.keyPattern && Boolean(error.keyPattern.slug)) ||
        (error.keyValue && error.keyValue.slug !== undefined) ||
        (typeof error.message === 'string' &&
          (error.message.includes('slug_1') ||
            error.message.includes('index: slug') ||
            error.message.includes('dup key: { slug:')));

      if (isSlugConflict) {
        const conflictErr = new Error(
          'A resource with this slug already exists or was created concurrently. Please retry.'
        );
        conflictErr.name = 'DuplicateSlugError';
        conflictErr.statusCode = 409;
        conflictErr.code = 11000;
        return next(conflictErr);
      }
    }
    next(error);
  }

  schema.post('save', function (error, doc, next) {
    handleSlugDuplicateError(error, next);
  });

  schema.post('insertMany', function (error, docs, next) {
    handleSlugDuplicateError(error, next);
  });
}

module.exports = slugPlugin;
