jest.mock("multer", () => {
  const mockMiddleware = jest.fn();

  const mockFields = jest.fn(() => mockMiddleware);

  const mockMulterInstance = {
    fields: mockFields,
  };

  const mockMulter = jest.fn(() => mockMulterInstance);

  mockMulter.memoryStorage = jest.fn(() => ({
    type: "memory",
  }));

  return mockMulter;
});

jest.mock("../../utils/appError", () => {
  return jest.fn().mockImplementation((message, statusCode, status) => {
    const error = new Error(message);

    error.statusCode = statusCode;
    error.status = status;

    return error;
  });
});

const multer = require("multer");
const AppError = require("../../utils/appError");

const uploadProductImages = require("../../middleware/upload");

// Capture Multer configuration after middleware initialization
const multerConfig = multer.mock.calls[0][0];

const mockFileFilter = multerConfig.fileFilter;

const mockFields = multer.mock.results[0].value.fields;

describe("Upload Product Images Middleware", () => {
  beforeEach(() => {
    // Do not clear Multer mocks because they were called
    // only once when the middleware module was loaded.
    AppError.mockClear();
  });

  // =========================
  // Multer Configuration
  // =========================

  describe("Multer Configuration", () => {
    test("should use memoryStorage", () => {
      expect(multer.memoryStorage).toHaveBeenCalledTimes(1);

      expect(multerConfig.storage).toEqual({
        type: "memory",
      });
    });

    test("should set maximum file size to 5MB", () => {
      expect(multerConfig.limits.fileSize).toBe(5 * 1024 * 1024);
    });

    test("should configure imageCover and images fields correctly", () => {
      expect(mockFields).toHaveBeenCalledWith([
        { name: "imageCover", maxCount: 1 },
        { name: "images", maxCount: 10 },
      ]);
    });

    test("should export the upload middleware", () => {
      expect(uploadProductImages).toBeDefined();
      expect(typeof uploadProductImages).toBe("function");
    });
  });

  // =========================
  // File Filter
  // =========================

  describe("File Filter", () => {
    test.each(["image/jpeg", "image/png", "image/webp"])(
      "should accept %s files",
      (mimetype) => {
        const req = {};

        const file = {
          mimetype,
        };

        const callback = jest.fn();

        mockFileFilter(req, file, callback);

        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith(null, true);

        expect(AppError).not.toHaveBeenCalled();
      },
    );

    test.each([
      "image/gif",
      "image/svg+xml",
      "image/bmp",
      "application/pdf",
      "text/plain",
    ])("should reject %s files", (mimetype) => {
      const req = {};

      const file = {
        mimetype,
      };

      const callback = jest.fn();

      mockFileFilter(req, file, callback);

      expect(callback).toHaveBeenCalledTimes(1);

      const [error, accepted] = callback.mock.calls[0];

      expect(error).toBeInstanceOf(Error);

      expect(error.message).toBe("Only JPG, PNG, and WEBP images are allowed");

      expect(error.statusCode).toBe(400);
      expect(error.status).toBe("fail");

      expect(accepted).toBe(false);

      expect(AppError).toHaveBeenCalledWith(
        "Only JPG, PNG, and WEBP images are allowed",
        400,
        "fail",
      );
    });
  });
});
