
const mongoose = require("mongoose");
const PasswordResetToken = require("../models/resetPasswordToken");
const User = require("../models/User");
const TEST_DB_URI=process.env.MONGO_TEST_URI||"mongodb://127.0.0.1:27017/ecommerce_test";
const getValidationError = async (doc) => {
  try {
    await doc.validate();
  } catch (err) {
    return err;
  }
  return null;
};

let testUser;

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
  await PasswordResetToken.init();
  testUser = await User.create({
    name: "Password Test User",
    email: "passwordtest@example.com",
    password: "Password123"
  });
}, 60000);

afterEach(async () => {
  await PasswordResetToken.deleteMany({});
});

afterAll(async () => {
  await PasswordResetToken.deleteMany({});
  if (testUser) await User.deleteOne({ _id: testUser._id });
  await mongoose.disconnect();
});

const validTokenData = () => ({
  userId: testUser._id,
  tokenHashed: "hashed-token-123",
  expiresAt: new Date(Date.now() + 60 * 60 * 1000)
});

describe("PasswordResetToken model", () => {
  describe("validation", () => {
    test("accepts valid data", async () => {
      const token = new PasswordResetToken(validTokenData());

      expect(await getValidationError(token)).toBeNull();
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

      const token = new PasswordResetToken(data);

      expect(await getValidationError(token)).toBeNull();
    });
  });

  describe("database", () => {
    test("saves a token with timestamps", async () => {
      const token = await PasswordResetToken.create(validTokenData());

      expect(token.createdAt).toBeDefined();
      expect(token.updatedAt).toBeDefined();
    });

    test("rejects duplicate tokenHashed values", async () => {
      const data = validTokenData();

      await PasswordResetToken.create(data);

      await expect(
        PasswordResetToken.create({
          ...data,
          userId: testUser._id
        })
      ).rejects.toMatchObject({ code: 11000 });
    });
  });
});
