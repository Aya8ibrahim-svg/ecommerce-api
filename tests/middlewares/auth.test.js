const bcryptjs = require("bcryptjs");
const jwt = require("jsonwebtoken");

const mockUserInstance = {
  username: "ahmed_123",
  email: "ahmed@example.com",
  phone: "01000000000",
  $locals: {},
  validate: jest.fn().mockResolvedValue(undefined),
  save: jest.fn().mockResolvedValue(undefined),
};

const MockUser = jest.fn(() => mockUserInstance);
MockUser.findOne = jest.fn();

jest.mock("../../../models/User", () => MockUser);
jest.mock("../../../models/OTP.model", () => ({
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findOneAndDelete: jest.fn(),
  deleteOne: jest.fn(),
}));
jest.mock("../../../utils/email", () => jest.fn());

const User = require("../../../models/User");
const OTP = require("../../../models/OTP.model");
const sendEmail = require("../../../utils/email");
const authController = require("../../../controllers/auth");

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("auth controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_ACCESS_TOKEN = "test-secret-key";
    mockUserInstance.$locals = {};
    mockUserInstance.validate.mockResolvedValue(undefined);
    mockUserInstance.save.mockResolvedValue(undefined);
  });

  test("routes/auth loads cleanly", () => {
    expect(() => require("../../../routes/auth")).not.toThrow();
  });

  describe("sendRegisterOtp", () => {
    test("stores OTP via findOneAndUpdate and sends email", async () => {
      User.findOne.mockResolvedValue(null);
      OTP.findOneAndUpdate.mockResolvedValue({ _id: "otp-1" });
      sendEmail.mockResolvedValue({});

      const req = {
        body: {
          username: "ahmed_123",
          email: "  Ahmed@Example.com ",
          password: "StrongPass-1",
          phone: "01000000000",
        },
      };
      const res = mockRes();
      const next = jest.fn();

      await authController.sendRegisterOtp(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(OTP.findOneAndUpdate).toHaveBeenCalledWith(
        { email: "ahmed@example.com", purpose: "register" },
        expect.any(Object),
        expect.objectContaining({ returnDocument: "after", upsert: true }),
      );
      expect(sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({ email: "ahmed@example.com" }),
      );
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test("deletes OTP and passes 502 AppError when email sending fails", async () => {
      User.findOne.mockResolvedValue(null);
      OTP.findOneAndUpdate.mockResolvedValue({ _id: "otp-fail" });
      OTP.deleteOne.mockResolvedValue({});
      sendEmail.mockRejectedValue(new Error("Invalid login"));
      const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      const req = {
        body: {
          username: "ahmed_123",
          email: "ahmed@example.com",
          password: "StrongPass-1",
        },
      };
      const res = mockRes();
      const next = jest.fn();

      await authController.sendRegisterOtp(req, res, next);

      expect(OTP.deleteOne).toHaveBeenCalledWith({ _id: "otp-fail" });
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 502,
          message: "Unable to send the verification email. Please try again.",
        }),
      );
      errSpy.mockRestore();
    });
  });

  describe("verifyOtpAndActivate", () => {
    test("verifies OTP, creates verified user without double hashing, and returns JWT", async () => {
      const otpHash = await bcryptjs.hash("123456", 4);
      const otpRecord = {
        _id: "otp-1",
        otp: otpHash,
        expiresAt: new Date(Date.now() + 60_000),
        attempts: 0,
        userData: {
          username: "ahmed_123",
          email: "ahmed@example.com",
          passwordHash: "hashed-pw",
          phone: "01000000000",
        },
      };
      OTP.findOne.mockResolvedValue(otpRecord);
      OTP.findOneAndDelete.mockResolvedValue(otpRecord);
      User.findOne.mockResolvedValue(null);

      const req = { body: { email: "ahmed@example.com", otp: "123456" } };
      const res = mockRes();
      const next = jest.fn();

      await authController.verifyOtpAndActivate(req, res, next);

      expect(next).not.toHaveBeenCalled();
      expect(mockUserInstance.$locals.passwordIsHashed).toBe(true);
      expect(mockUserInstance.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      const payload = res.json.mock.calls[0][0];
      expect(payload.success).toBe(true);
      expect(jwt.verify(payload.token, "test-secret-key")).toBeDefined();
    });

    test("increments attempts atomically on wrong OTP", async () => {
      const otpHash = await bcryptjs.hash("123456", 4);
      const otpRecord = {
        _id: "otp-2",
        otp: otpHash,
        expiresAt: new Date(Date.now() + 60_000),
        attempts: 0,
      };
      OTP.findOne.mockResolvedValue(otpRecord);
      OTP.findOneAndUpdate.mockResolvedValue({ ...otpRecord, attempts: 1 });

      const req = { body: { email: "ahmed@example.com", otp: "000000" } };
      const res = mockRes();
      const next = jest.fn();

      await authController.verifyOtpAndActivate(req, res, next);

      expect(OTP.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: "otp-2", attempts: { $lt: 5 } },
        { $inc: { attempts: 1 } },
        { returnDocument: "after" },
      );
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: "The verification code is incorrect.",
        }),
      );
    });
  });

  describe("sendResetOtp & verifyResetOtp", () => {
    test("sendResetOtp stores OTP and verifyResetOtp consumes it", async () => {
      User.findOne.mockResolvedValue({
        _id: "u-1",
        email: "ahmed@example.com",
      });
      OTP.findOneAndUpdate.mockResolvedValue({ _id: "otp-reset" });
      sendEmail.mockResolvedValue({});

      const req1 = { body: { email: "ahmed@example.com" } };
      const res1 = mockRes();
      const next1 = jest.fn();
      await authController.sendResetOtp(req1, res1, next1);

      expect(next1).not.toHaveBeenCalled();
      expect(res1.status).toHaveBeenCalledWith(200);

      const otpHash = await bcryptjs.hash("654321", 4);
      const resetRecord = {
        _id: "otp-reset",
        otp: otpHash,
        expiresAt: new Date(Date.now() + 60_000),
        attempts: 0,
      };
      OTP.findOne.mockResolvedValue(resetRecord);
      OTP.findOneAndDelete.mockResolvedValue(resetRecord);

      const req2 = { body: { email: "ahmed@example.com", otp: "654321" } };
      const res2 = mockRes();
      const next2 = jest.fn();
      await authController.verifyResetOtp(req2, res2, next2);

      expect(next2).not.toHaveBeenCalled();
      expect(res2.status).toHaveBeenCalledWith(200);
      expect(res2.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, canSetPassword: true }),
      );
    });
  });
});
