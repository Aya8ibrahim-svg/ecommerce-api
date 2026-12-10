const mongoose = require("mongoose");
const OTP = require("../../models/OTP.model");
const TEST_DB_URI =
  process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/ecommerce_test";
const validData = (overrides = {}) => ({
  email: "yarakhattab@gmail.com",
  otp: "123456",
  expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  ...overrides,
});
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
}, 60000);
afterEach(async () => {
  await OTP.deleteMany({});
});
afterAll(async () => {
  await OTP.collection.drop().catch(() => {});
  await mongoose.disconnect();
});
describe("OTP model", () => {
  describe("validation", () => {
    test("accepts valid data", async () => {
      expect(await getValidationError(new OTP(validData()))).toBeNull();
    });
    test("rejects missing email", async () => {
      const err = await getValidationError(
        new OTP(validData({ email: undefined })),
      );
      expect(err.errors.email.kind).toBe("required");
    });
    test("rejects missing otp", async () => {
      const err = await getValidationError(
        new OTP(validData({ otp: undefined })),
      );
      expect(err.errors.otp.kind).toBe("required");
    });
    test("rejects missing expiresAt", async () => {
      const err = await getValidationError(
        new OTP(validData({ expiresAt: undefined })),
      );
      expect(err.errors.expiresAt.kind).toBe("required");
    });
    test("rejects an invalid expiresAt date", async () => {
      const err = await getValidationError(
        new OTP(validData({ expiresAt: "not-a-date" })),
      );
      expect(err.errors.expiresAt.name).toBe("CastError");
    });
  });
  describe("database", () => {
    test("stores userData correctly", async () => {
      const userData = { username: "Yara", email: "yarakhattab@gmail.com" };
      const saved = await OTP.create(validData({ userData }));
      const found = await OTP.findById(saved._id).lean();
      expect(found.userData).toEqual(userData);
    });
    test("adds createdAt / updatedAt timestamps", async () => {
      const otp = await OTP.create(validData());
      expect(otp.createdAt).toBeInstanceOf(Date);
      expect(otp.updatedAt).toBeInstanceOf(Date);
    });
    test("stores the otp value as a string", async () => {
      const otp = await OTP.create(validData({ otp: 123456 }));
      expect(typeof otp.otp).toBe("string");
      expect(otp.otp).toBe("123456");
    });
  });
});
