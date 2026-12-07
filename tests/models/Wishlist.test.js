const mongoose = require("mongoose");
const Wishlist = require("../../models/Wishlist");
const TEST_DB_URI =
  process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/ecommerce_test";
const newId = () => new mongoose.Types.ObjectId();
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
  await Wishlist.init();
}, 60000);
afterEach(async () => {
  await Wishlist.deleteMany({});
});
afterAll(async () => {
  await Wishlist.collection.drop().catch(() => {});
  await mongoose.disconnect();
});
describe("Wishlist model", () => {
  describe("validation", () => {
    test("accepts valid data", async () => {
      const wishlist = new Wishlist({
        user: newId(),
        products: [newId(), newId()],
      });
      expect(await getValidationError(wishlist)).toBeNull();
    });
    test("rejects missing user", async () => {
      const err = await getValidationError(new Wishlist({ products: [] }));
      expect(err.errors.user.kind).toBe("required");
    });
    test("accepts empty products array", async () => {
      expect(
        await getValidationError(new Wishlist({ user: newId(), products: [] })),
      ).toBeNull();
    });
    test("defaults products to an empty array when omitted", () => {
      const wishlist = new Wishlist({ user: newId() });
      expect(wishlist.products).toHaveLength(0);
    });
    test("rejects invalid user ObjectId", async () => {
      const err = await getValidationError(
        new Wishlist({ user: "invalid-id", products: [] }),
      );
      expect(err.errors.user.name).toBe("CastError");
    });
    test("rejects invalid product ObjectId", async () => {
      const err = await getValidationError(
        new Wishlist({ user: newId(), products: ["invalid-id"] }),
      );
      expect(err).not.toBeNull();
      expect(
        Object.keys(err.errors).some((k) => k.startsWith("products")),
      ).toBe(true);
    });
  });
  describe("database", () => {
    test("saves and adds createdAt / updatedAt timestamps", async () => {
      const wishlist = await Wishlist.create({
        user: newId(),
        products: [newId()],
      });
      expect(wishlist.createdAt).toBeInstanceOf(Date);
      expect(wishlist.updatedAt).toBeInstanceOf(Date);
    });
    test("stores the products that were sent", async () => {
      const ids = [newId(), newId()];
      const saved = await Wishlist.create({ user: newId(), products: ids });
      const found = await Wishlist.findById(saved._id);
      expect(found.products.map(String)).toEqual(ids.map(String));
    });
    test("rejects a second wishlist for the same user (E11000)", async () => {
      const userId = newId();
      await Wishlist.create({ user: userId, products: [] });
      await expect(
        Wishlist.create({ user: userId, products: [] }),
      ).rejects.toMatchObject({ code: 11000 });
    });
    test("allows different users to each have a wishlist", async () => {
      await Wishlist.create({ user: newId() });
      await expect(Wishlist.create({ user: newId() })).resolves.toBeDefined();
    });
  });
});
