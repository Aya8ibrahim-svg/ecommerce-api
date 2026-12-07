const mongoose = require("mongoose");
const Category = require("../../models/Category");
const TEST_DB_URI =
  process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/ecommerce_test";
const getValidationError = async (doc) => {
  try {
    await doc.validate();
  } catch (err) {
    return err;
  }
  return null;
};
beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
  await Category.init();
}, 60000);
afterEach(async () => {
  await Category.deleteMany({});
});
afterAll(async () => {
  await Category.collection.drop().catch(() => {});
  await mongoose.disconnect();
});
describe("Category model", () => {
  describe("validation", () => {
    test("accepts valid data", async () => {
      const category = new Category({
        name: "Electronics",
        description: "Electronic devices",
        image: "electronics.jpg",
      });
      expect(await getValidationError(category)).toBeNull();
    });
    test("rejects missing name", async () => {
      const err = await getValidationError(
        new Category({ description: "Electronic devices" }),
      );
      expect(err.errors.name.message).toBe("Category name is required");
    });
    test("rejects a name that is only spaces (trimmed to empty)", async () => {
      const err = await getValidationError(new Category({ name: "     " }));
      expect(err.errors.name.kind).toBe("required");
    });
    test("rejects name shorter than 2 characters", async () => {
      const err = await getValidationError(new Category({ name: "A" }));
      expect(err.errors.name.message).toBe(
        "Category name must be at least 2 characters",
      );
    });
    test("accepts name with exactly 2 characters", async () => {
      expect(await getValidationError(new Category({ name: "TV" }))).toBeNull();
    });
    test("rejects name longer than 50 characters", async () => {
      const err = await getValidationError(
        new Category({ name: "A".repeat(51) }),
      );
      expect(err.errors.name.message).toBe(
        "Category name cannot exceed 50 characters",
      );
    });
    test("accepts name with exactly 50 characters", async () => {
      expect(
        await getValidationError(new Category({ name: "A".repeat(50) })),
      ).toBeNull();
    });
  });
  describe("setters and defaults", () => {
    test("converts name to lowercase", () => {
      expect(new Category({ name: "Electronics" }).name).toBe("electronics");
    });
    test("removes spaces around name", () => {
      expect(new Category({ name: "  Electronics  " }).name).toBe(
        "electronics",
      );
    });
    test("removes spaces around description", () => {
      const category = new Category({
        name: "Electronics",
        description: "  Electronic devices  ",
      });
      expect(category.description).toBe("Electronic devices");
    });
    test("uses default empty description and image", () => {
      const category = new Category({ name: "Electronics" });
      expect(category.description).toBe("");
      expect(category.image).toBe("");
    });
  });
  describe("database", () => {
    test("adds createdAt / updatedAt timestamps on save", async () => {
      const category = await Category.create({ name: "Electronics" });
      expect(category.createdAt).toBeInstanceOf(Date);
      expect(category.updatedAt).toBeInstanceOf(Date);
    });
    test("rejects duplicate category name (E11000)", async () => {
      await Category.create({ name: "Electronics" });
      await expect(
        Category.create({ name: "Electronics" }),
      ).rejects.toMatchObject({ code: 11000 });
    });
    test("treats Electronics and electronics as the same category", async () => {
      await Category.create({ name: "Electronics" });
      await expect(
        Category.create({ name: "electronics" }),
      ).rejects.toMatchObject({ code: 11000 });
    });
    test("allows different category names", async () => {
      await Category.create({ name: "Electronics" });
      await expect(Category.create({ name: "Books" })).resolves.toBeDefined();
    });
  });
});
