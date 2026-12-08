const sharp = require("sharp");
const AppError = require("../utils/appError");

// Configuration

const ALLOWED_FORMATS = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const MAX_INPUT_PIXELS = 40_000_000;
const MAX_IMAGE_WIDTH = 2500;
const MAX_IMAGE_HEIGHT = 2500;

// Process Images Middleware

const processImages = async (req, res, next) => {
  try {
    const files = Object.values(req.files || {}).flat();

    for (const file of files) {
      if (!Buffer.isBuffer(file.buffer)) {
        return next(new AppError("Invalid image buffer", 400, "fail"));
      }

      // 1. Read actual image metadata
      const metadata = await sharp(file.buffer, {
        failOn: "warning",
        limitInputPixels: MAX_INPUT_PIXELS,
        animated: false,
      }).metadata();

      // 2. Validate actual image format
      const detectedMime = ALLOWED_FORMATS[metadata.format];

      if (!detectedMime) {
        return next(
          new AppError(
            "Only JPG, PNG, and WEBP images are allowed",
            400,
            "fail",
          ),
        );
      }

      // 3. Compare actual format with declared MIME type
      if (detectedMime !== file.mimetype) {
        return next(
          new AppError(
            "File content does not match its MIME type",
            400,
            "fail",
          ),
        );
      }

      // 4. Reject animated or multi-page images
      if (metadata.pages > 1) {
        return next(
          new AppError("Animated images are not allowed", 400, "fail"),
        );
      }

      // 5. Decode, resize, and re-encode
      const { data, info } = await sharp(file.buffer, {
        failOn: "warning",
        limitInputPixels: MAX_INPUT_PIXELS,
        animated: false,
      })
        .rotate()
        .resize({
          width: MAX_IMAGE_WIDTH,
          height: MAX_IMAGE_HEIGHT,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({
          quality: 85,
        })
        .toBuffer({ resolveWithObject: true });

      // 6. Replace original file with processed image
      file.buffer = data;
      file.mimetype = "image/webp";
      file.size = info.size;
    }

    next();
  } catch (error) {
    // Invalid or corrupted image
    if (
      error.message?.includes("Input buffer") ||
      error.message?.includes("pixel limit") ||
      error.message?.includes("unsupported image format")
    ) {
      return next(
        new AppError("Invalid, corrupted, or unsupported image", 400, "fail"),
      );
    }

    next(error);
  }
};

module.exports = processImages;
