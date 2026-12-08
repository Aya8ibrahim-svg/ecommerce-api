const mongoose = require("mongoose");
const bcryptjs = require("bcryptjs");
const User = require("../../models/User");
const TEST_DB_URI =
  process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/ecommerce_test";
const PASSWORD = "Yaraaa-4";
const EMAIL = "yarakhattab@gmail.com";
const validData = (overrides = {}) => ({
  username: "yara",
  email: EMAIL,
  password: PASSWORD,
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
  await User.init();
}, 60000);
afterEach(async () => {
  await User.deleteMany({});
});
afterAll(async () => {
  await User.collection.drop().catch(() => {});
  await mongoose.disconnect();
});
describe("User model", () => {
  describe("required fields", () => {
    test("accepts valid data", async () => {
      expect(await getValidationError(new User(validData()))).toBeNull();
    });
    test.each(["username", "email", "password"])(
      "rejects missing %s",
      async (field) => {
        const err = await getValidationError(
          new User(validData({ [field]: undefined })),
        );
        expect(err.errors[field].kind).toBe("required");
      },
    );
  });
  describe("username", () => {
    test("rejects username shorter than 3 characters", async () => {
      const err = await getValidationError(
        new User(validData({ username: "ya" })),
      );
      expect(err.errors.username.kind).toBe("minlength");
    });
    test("accepts username with exactly 3 characters", async () => {
      expect(
        await getValidationError(new User(validData({ username: "yar" }))),
      ).toBeNull();
    });
    test("rejects username longer than 30 characters", async () => {
      const err = await getValidationError(
        new User(validData({ username: "a".repeat(31) })),
      );
      expect(err.errors.username.kind).toBe("maxlength");
    });
    test("accepts username with exactly 30 characters", async () => {
      expect(
        await getValidationError(
          new User(validData({ username: "a".repeat(30) })),
        ),
      ).toBeNull();
    });
    test("rejects username with invalid characters", async () => {
      const err = await getValidationError(
        new User(validData({ username: "yara@123" })),
      );
      expect(err.errors.username.kind).toBe("regexp");
    });
    test("accepts allowed special characters (_ . -)", async () => {
      expect(
        await getValidationError(
          new User(validData({ username: "yara_k.h-1" })),
        ),
      ).toBeNull();
    });
    test("converts username to lowercase", () => {
      expect(new User(validData({ username: "YaraKhattab" })).username).toBe(
        "yarakhattab",
      );
    });
    test("removes spaces around username", () => {
      expect(new User(validData({ username: "  yara  " })).username).toBe(
        "yara",
      );
    });
  });
  describe("email", () => {
    test("removes spaces around email", () => {
      expect(
        new User(validData({ email: "  yarakhattab@gmail.com  " })).email,
      ).toBe("yarakhattab@gmail.com");
    });
    test("converts email to lowercase", () => {
      expect(
        new User(validData({ email: "Yarakhattab@Gmail.COM" })).email,
      ).toBe("yarakhattab@gmail.com");
    });
    test.each(["yara-khattab", "yara@", "@gmail.com", "yara@gmail"])(
      "rejects invalid email '%s'",
      async (email) => {
        const err = await getValidationError(new User(validData({ email })));
        expect(err.errors.email.message).toBe("Enter a valid email");
      },
    );
  });
  describe("password", () => {
    test("rejects password shorter than 8 characters", async () => {
      const err = await getValidationError(
        new User(validData({ password: "Ab-1" })),
      );
      expect(err.errors.password).toBeDefined();
    });
    test.each([
      ["without uppercase letter", "yaraaa-4"],
      ["without lowercase letter", "YARAAAA-4"],
      ["without a number", "Yaraaaaa-"],
      ["without a special character", "Yaraaaa4"],
    ])("rejects password %s", async (_label, password) => {
      const err = await getValidationError(new User(validData({ password })));
      expect(err.errors.password.message).toMatch(/Password must contain/);
    });
  });
  describe("role, defaults and phone", () => {
    test("rejects invalid role", async () => {
      const err = await getValidationError(
        new User(validData({ role: "manager" })),
      );
      expect(err.errors.role.kind).toBe("enum");
    });
    test.each(["admin", "seller", "customer"])(
      "accepts role '%s'",
      async (role) => {
        expect(
          await getValidationError(new User(validData({ role }))),
        ).toBeNull();
      },
    );
    test("uses default role and verification status", () => {
      const user = new User(validData());
      expect(user.role).toBe("customer");
      expect(user.isVerified).toBe(false);
    });
    test("removes spaces around phone", () => {
      expect(new User(validData({ phone: "  01234567890  " })).phone).toBe(
        "01234567890",
      );
    });
  });
  describe("password hashing", () => {
    test("hashes password before saving", async () => {
      const user = await new User(validData()).save();
      expect(user.password).not.toBe(PASSWORD);
      expect(await bcryptjs.compare(PASSWORD, user.password)).toBe(true);
    });
    test("does not hash the password again when other fields change", async () => {
      await new User(validData()).save();
      const found = await User.findOne({ email: EMAIL }).select("+password");
      const firstHash = found.password;
      found.phone = "01234567890";
      await found.save();
      const after = await User.findOne({ email: EMAIL }).select("+password");
      expect(after.password).toBe(firstHash);
      expect(await bcryptjs.compare(PASSWORD, after.password)).toBe(true);
    });
    test("hashes again when the password is changed", async () => {
      await new User(validData()).save();
      const found = await User.findOne({ email: EMAIL }).select("+password");
      const oldHash = found.password;
      found.password = "NewPass-9";
      await found.save();
      const after = await User.findOne({ email: EMAIL }).select("+password");
      expect(after.password).not.toBe(oldHash);
      expect(await bcryptjs.compare("NewPass-9", after.password)).toBe(true);
    });
    test("password is hidden from normal queries (select: false)", async () => {
      await new User(validData()).save();
      const found = await User.findOne({ email: EMAIL });
      expect(found.password).toBeUndefined();
    });
  });
  describe("unique fields", () => {
    test("rejects duplicate email with different case (E11000)", async () => {
      await new User(
        validData({ username: "ali1", email: "Ali@gmail.com" }),
      ).save();
      await expect(
        new User(
          validData({ username: "ali2", email: "ali@gmail.com" }),
        ).save(),
      ).rejects.toMatchObject({ code: 11000, keyPattern: { email: 1 } });
    });
    test("rejects duplicate username (E11000)", async () => {
      await new User(validData({ email: "a@gmail.com" })).save();
      await expect(
        new User(validData({ email: "b@gmail.com" })).save(),
      ).rejects.toMatchObject({ code: 11000, keyPattern: { username: 1 } });
    });
    test("rejects duplicate username with different case (lowercase setter)", async () => {
      await new User(
        validData({ username: "Yara", email: "a@gmail.com" }),
      ).save();
      await expect(
        new User(validData({ username: "YARA", email: "b@gmail.com" })).save(),
      ).rejects.toMatchObject({ code: 11000 });
    });
    test("rejects duplicate phone (E11000)", async () => {
      await new User(
        validData({
          username: "yara1",
          email: "a@gmail.com",
          phone: "01234567890",
        }),
      ).save();
      await expect(
        new User(
          validData({
            username: "yara2",
            email: "b@gmail.com",
            phone: "01234567890",
          }),
        ).save(),
      ).rejects.toMatchObject({ code: 11000, keyPattern: { phone: 1 } });
    });
    test("allows multiple users without a phone number", async () => {
      await new User(
        validData({ username: "yara1", email: "a@gmail.com" }),
      ).save();
      await expect(
        new User(validData({ username: "yara2", email: "b@gmail.com" })).save(),
      ).resolves.toBeDefined();
    });
  });
  describe("timestamps", () => {
    test("adds createdAt / updatedAt on save", async () => {
      const user = await new User(validData()).save();
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.updatedAt).toBeInstanceOf(Date);
    });
  });
});
