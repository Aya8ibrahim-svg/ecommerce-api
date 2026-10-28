const mongoose = require("mongoose");
const Product = require("../models/Product");
const TEST_DB_URI=process.env.MONGO_TEST_URI||"mongodb://127.0.0.1:27017/ecommerce_test";
const getValidationError = async (doc) => {
  try {
    await doc.validate();
  } catch (err) {
    return err;
  }
  return null;
};
const validProductData = () => ({
  name: "Wireless Keyboard",
  description: "A reliable wireless keyboard for everyday use",
  price: 500,
  stock: 10,
  category: new mongoose.Types.ObjectId(),
  imageCover: "https://example.com/keyboard.jpg"
});

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
}, 60000);

afterEach(async () => {
  await Product.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe("Product model", () => {
  describe("validation", () => {
    test("accepts valid data", async () => {
      const product = new Product(validProductData());

      expect(await getValidationError(product)).toBeNull();
    });

    test("rejects missing required fields", async () => {
      const data = validProductData();
      delete data.name;
      delete data.description;
      delete data.category;

      const err = await getValidationError(new Product(data));

      expect(err.errors.name).toBeDefined();
      expect(err.errors.description).toBeDefined();
      expect(err.errors.category).toBeDefined();
    });

    test("rejects name shorter than 3 characters", async () => {
      const data = validProductData();
      data.name = "TV";

      const err = await getValidationError(new Product(data));

      expect(err.errors.name).toBeDefined();
    });

    test("rejects description shorter than 20 characters", async () => {
      const data = validProductData();
      data.description = "Short description";

      const err = await getValidationError(new Product(data));

      expect(err.errors.description).toBeDefined();
    });

    test("rejects negative price and stock", async () => {
      const data = validProductData();
      data.price = -10;
      data.stock = -1;

      const err = await getValidationError(new Product(data));

      expect(err.errors.price).toBeDefined();
      expect(err.errors.stock).toBeDefined();
    });

    test("rejects invalid cover image URL", async () => {
      const data = validProductData();
      data.imageCover = "not-a-url";

      const err = await getValidationError(new Product(data));

      expect(err.errors.imageCover).toBeDefined();
    });

    test("rejects more than 10 images", async () => {
      const data = validProductData();
      data.images = Array(11).fill("https://example.com/image.jpg");

      const err = await getValidationError(new Product(data));

      expect(err.errors.images).toBeDefined();
    });

    test("rejects ratings average outside the allowed range", async () => {
      const data = validProductData();
      data.ratingsAverage = 6;

      const err = await getValidationError(new Product(data));

      expect(err.errors.ratingsAverage).toBeDefined();
    });

    test("rejects discounted price greater than original price", async () => {
      const data = validProductData();
      data.price = 500;
      data.priceAfterDiscount = 600;

      const err = await getValidationError(new Product(data));

      expect(err.errors.priceAfterDiscount).toBeDefined();
    });
  });

  describe("setters and defaults", () => {
    test("trims product name and description", () => {
      const product = new Product({
        ...validProductData(),
        name: "  Wireless Keyboard  ",
        description: "  A reliable wireless keyboard for everyday use  "
      });

      expect(product.name).toBe("Wireless Keyboard");
      expect(product.description).toBe("A reliable wireless keyboard for everyday use");
    });

    test("uses default values", () => {
      const product = new Product(validProductData());

      expect(product.stock).toBe(10);
      expect(product.priceAfterDiscount).toBeNull();
      expect(product.images).toEqual([]);
      expect(product.ratingsAverage).toBe(0);
      expect(product.ratingsQuantity).toBe(0);
      expect(product.sold).toBe(0);
      expect(product.isActive).toBe(true);
      expect(product.isFeatured).toBe(false);
    });

    test("generates a slug from product name", () => {
      const product = new Product(validProductData());

      expect(product.slug).toBeDefined();
      expect(product.slug).toContain("wireless-keyboard");
    });
  });

  describe("virtuals", () => {
    test("returns true when product is in stock", () => {
      const product = new Product(validProductData());

      expect(product.inStock).toBe(true);
    });

    test("returns false when stock is zero", () => {
      const product = new Product({
        ...validProductData(),
        stock: 0
      });

      expect(product.inStock).toBe(false);
    });
  });

  describe("protected fields", () => {
    test("prevents direct modification of sold", async () => {
      const product = new Product(validProductData());
      await product.validate();

      product.isNew = false;
      product.sold = 5;

      const err = await getValidationError(product);

      expect(err.errors.sold).toBeDefined();
    });

    test("prevents direct modification of rating fields", async () => {
      const product = new Product(validProductData());
      await product.validate();

      product.isNew = false;
      product.ratingsAverage = 4;
      product.ratingsQuantity = 2;

      const err = await getValidationError(product);

      expect(err.errors.ratingsAverage).toBeDefined();
    });
  });

  describe("database", () => {
    test("saves product with timestamps", async () => {
      const data = validProductData();

      const Category = require("../models/Category");
      const category = await Category.create({
        name: "product-test-category"
      });

      data.category = category._id;

      const product = await Product.create(data);

      expect(product.createdAt).toBeInstanceOf(Date);
      expect(product.updatedAt).toBeInstanceOf(Date);
    });

    test("rejects duplicate slug", async () => {
      const Category = require("../models/Category");
      const category = await Category.create({
        name: "product-test-category"
      });

      const data = {
        ...validProductData(),
        category: category._id
      };

      await Product.create(data);

      await expect(
        Product.create(data)
      ).rejects.toMatchObject({ code: 11000 });
    });
  });
});
