const mongoose = require("mongoose");
const PasswordResetToken = require("../../models/resetPasswordToken");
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
const validTokenData = () => ({
  userId: new mongoose.Types.ObjectId(),
  tokenHashed: "hashed-token-123",
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
});
beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
  await PasswordResetToken.init();
}, 60000);
afterEach(async () => {
  await PasswordResetToken.deleteMany({});
});
afterAll(async () => {
  await PasswordResetToken.collection.drop().catch(() => {});
  await mongoose.disconnect();
});
describe("PasswordResetToken model", () => {
  describe("validation", () => {
    test("accepts valid data", async () => {
      expect(
        await getValidationError(new PasswordResetToken(validTokenData())),
      ).toBeNull();
    });
    test("rejects missing required fields", async () => {
      const data = validTokenData();
      delete data.userId;
      delete data.tokenHashed;
      delete data.expiresAt;
      const err = await getValidationError(new PasswordResetToken(data));
      expect(err.errors.userId).toBeDefined();
      expect(err.errors.tokenHashed).toBeDefined();
      expect(err.errors.expiresAt).toBeDefined();
    });
    test("uses null as the default value for useAt", () => {
      const token = new PasswordResetToken(validTokenData());
      expect(token.useAt).toBeNull();
    });
    test("accepts a valid useAt date", async () => {
      const data = validTokenData();
      data.useAt = new Date();
      expect(await getValidationError(new PasswordResetToken(data))).toBeNull();
    });
  });
  describe("database", () => {
    test("saves a token with timestamps", async () => {
      const token = await PasswordResetToken.create(validTokenData());
      expect(token.createdAt).toBeInstanceOf(Date);
      expect(token.updatedAt).toBeInstanceOf(Date);
    });
    test("rejects duplicate tokenHashed values", async () => {
      const data = validTokenData();
      await PasswordResetToken.create(data);
      await expect(PasswordResetToken.create(data)).rejects.toMatchObject({
        code: 11000,
      });
    });
  });
});
