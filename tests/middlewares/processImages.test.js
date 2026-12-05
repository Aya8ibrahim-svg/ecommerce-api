jest.mock("sharp", () => jest.fn());

const sharp = require("sharp");
const AppError = require("../../utils/appError");
const processImages = require("../../middleware/processImages");

describe("Process Images Middleware", () => {
  let req;
  let res;
  let next;

  let mockMetadata;
  let mockProcessedOutput;
  let mockMetadataError;
  let mockProcessingError;

  const createFile = (mimetype = "image/jpeg") => ({
    buffer: Buffer.from("original-image"),
    mimetype,
    size: 1000,
  });

  beforeEach(() => {
    jest.clearAllMocks();

    req = {
      files: {
        imageCover: [createFile()],
        images: [],
      },
    };

    res = {};
    next = jest.fn();

    mockMetadata = {
      format: "jpeg",
      width: 1000,
      height: 800,
      pages: 1,
    };

    mockProcessedOutput = {
      data: Buffer.from("processed-image"),
      info: {
        size: 500,
        width: 1000,
        height: 800,
        format: "webp",
      },
    };

    mockMetadataError = null;
    mockProcessingError = null;

    // Mock Sharp pipeline
    sharp.mockImplementation(() => ({
      metadata: jest.fn().mockImplementation(() => {
        if (mockMetadataError) {
          return Promise.reject(mockMetadataError);
        }

        return Promise.resolve(mockMetadata);
      }),

      rotate: jest.fn().mockReturnThis(),

      resize: jest.fn().mockReturnThis(),

      webp: jest.fn().mockReturnThis(),

      toBuffer: jest.fn().mockImplementation(() => {
        if (mockProcessingError) {
          return Promise.reject(mockProcessingError);
        }

        return Promise.resolve(mockProcessedOutput);
      }),
    }));
  });

  // Successful Processing

  describe("Successful Processing", () => {
    test("should process a valid JPEG image", async () => {
      await processImages(req, res, next);

      const file = req.files.imageCover[0];

      expect(file.buffer).toEqual(mockProcessedOutput.data);
      expect(file.mimetype).toBe("image/webp");
      expect(file.size).toBe(500);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    });

    test.each([
      ["jpeg", "image/jpeg"],
      ["png", "image/png"],
      ["webp", "image/webp"],
    ])("should accept valid %s images", async (format, mimetype) => {
      mockMetadata.format = format;

      req.files.imageCover[0].mimetype = mimetype;

      await processImages(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();

      expect(req.files.imageCover[0].mimetype).toBe("image/webp");
    });

    test("should process multiple images", async () => {
      const cover = createFile("image/jpeg");
      const image1 = createFile("image/jpeg");
      const image2 = createFile("image/jpeg");

      req.files = {
        imageCover: [cover],
        images: [image1, image2],
      };

      mockMetadata.format = "jpeg";

      await processImages(req, res, next);

      expect(sharp).toHaveBeenCalledTimes(6);

      expect(cover.mimetype).toBe("image/webp");
      expect(image1.mimetype).toBe("image/webp");
      expect(image2.mimetype).toBe("image/webp");

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    });

    test("should call next when there are no uploaded files", async () => {
      req.files = {};

      await processImages(req, res, next);

      expect(sharp).not.toHaveBeenCalled();

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
    });

    test("should call next when req.files is undefined", async () => {
      req.files = undefined;

      await processImages(req, res, next);

      expect(sharp).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith();
    });
  });

  // Buffer Validation

  describe("Buffer Validation", () => {
    test("should reject files with invalid buffer", async () => {
      req.files.imageCover[0].buffer = "invalid-buffer";

      await processImages(req, res, next);

      const error = next.mock.calls[0][0];

      expect(error).toBeInstanceOf(AppError);

      expect(error.message).toBe("Invalid image buffer");
      expect(error.statusCode).toBe(400);
      expect(error.statusText).toBe("fail");

      expect(sharp).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledTimes(1);
    });

    test("should reject files with null buffer", async () => {
      req.files.imageCover[0].buffer = null;

      await processImages(req, res, next);

      expect(next.mock.calls[0][0]).toBeInstanceOf(AppError);
      expect(next.mock.calls[0][0].message).toBe("Invalid image buffer");
    });
  });

  // Actual Image Format

  describe("Image Format Validation", () => {
    test("should reject unsupported image formats", async () => {
      mockMetadata.format = "tiff";

      await processImages(req, res, next);

      const error = next.mock.calls[0][0];

      expect(error).toBeInstanceOf(AppError);

      expect(error.message).toBe("Only JPG, PNG, and WEBP images are allowed");

      expect(error.statusCode).toBe(400);
      expect(error.statusText).toBe("fail");

      // Processing pipeline should not start
      expect(sharp).toHaveBeenCalledTimes(1);

      expect(next).toHaveBeenCalledTimes(1);
    });

    test("should reject when actual format does not match MIME type", async () => {
      mockMetadata.format = "png";

      req.files.imageCover[0].mimetype = "image/jpeg";

      await processImages(req, res, next);

      const error = next.mock.calls[0][0];

      expect(error).toBeInstanceOf(AppError);

      expect(error.message).toBe("File content does not match its MIME type");

      expect(error.statusCode).toBe(400);
      expect(error.statusText).toBe("fail");

      expect(sharp).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  // Animated Images

  describe("Animated Image Validation", () => {
    test("should reject animated images with multiple pages", async () => {
      mockMetadata.pages = 2;

      await processImages(req, res, next);

      const error = next.mock.calls[0][0];

      expect(error).toBeInstanceOf(AppError);

      expect(error.message).toBe("Animated images are not allowed");

      expect(error.statusCode).toBe(400);
      expect(error.statusText).toBe("fail");

      expect(sharp).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledTimes(1);
    });

    test("should accept images with one page", async () => {
      mockMetadata.pages = 1;

      await processImages(req, res, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.files.imageCover[0].mimetype).toBe("image/webp");
    });
  });

  // Sharp Processing Options

  describe("Sharp Processing Configuration", () => {
    test("should use the expected input options", async () => {
      await processImages(req, res, next);

      expect(sharp).toHaveBeenCalledTimes(2);

      expect(sharp).toHaveBeenNthCalledWith(1, expect.any(Buffer), {
        failOn: "warning",
        limitInputPixels: 40_000_000,
        animated: false,
      });

      expect(sharp).toHaveBeenNthCalledWith(2, expect.any(Buffer), {
        failOn: "warning",
        limitInputPixels: 40_000_000,
        animated: false,
      });
    });

    test("should rotate, resize and convert image to WEBP", async () => {
      await processImages(req, res, next);

      const processingPipeline = sharp.mock.results[1].value;

      expect(processingPipeline.rotate).toHaveBeenCalledTimes(1);

      expect(processingPipeline.resize).toHaveBeenCalledWith({
        width: 2500,
        height: 2500,
        fit: "inside",
        withoutEnlargement: true,
      });

      expect(processingPipeline.webp).toHaveBeenCalledWith({
        quality: 85,
      });

      expect(processingPipeline.toBuffer).toHaveBeenCalledWith({
        resolveWithObject: true,
      });
    });
  });

  // Corrupted Images

  describe("Corrupted Image Handling", () => {
    test.each([
      "Input buffer has corrupt header",
      "Image exceeds pixel limit",
      "unsupported image format",
    ])(
      "should return AppError for image processing error: %s",
      async (message) => {
        mockMetadataError = new Error(message);

        await processImages(req, res, next);

        const error = next.mock.calls[0][0];

        expect(error).toBeInstanceOf(AppError);

        expect(error.message).toBe("Invalid, corrupted, or unsupported image");

        expect(error.statusCode).toBe(400);
        expect(error.statusText).toBe("fail");

        expect(next).toHaveBeenCalledTimes(1);
      },
    );

    test("should pass unexpected Sharp errors to the error handler", async () => {
      const originalError = new Error("Unexpected Sharp failure");

      mockMetadataError = originalError;

      await processImages(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith(originalError);
    });

    test("should handle corrupted image during toBuffer processing", async () => {
      mockProcessingError = new Error(
        "Input buffer contains invalid image data",
      );

      await processImages(req, res, next);

      const error = next.mock.calls[0][0];

      expect(error).toBeInstanceOf(AppError);

      expect(error.message).toBe("Invalid, corrupted, or unsupported image");

      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  // Processing Failure

  describe("Processing Failure", () => {
    test("should not process remaining images after an error", async () => {
      const file1 = createFile("image/jpeg");
      const file2 = createFile("image/jpeg");

      req.files = {
        images: [file1, file2],
      };

      mockMetadataError = new Error("Input buffer has corrupt header");

      await processImages(req, res, next);

      expect(sharp).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledTimes(1);

      expect(file2.mimetype).toBe("image/jpeg");
    });

    test("should not call next more than once when an image fails", async () => {
      mockMetadata.format = "tiff";

      await processImages(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});
