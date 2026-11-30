const crypto = require("crypto");
const bcryptjs = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const OTP = require("../models/OTP.model");
const sendEmail = require("../utils/email");
const AppError = require("../utils/appError");

const OTP_EXPIRES_IN_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const createOtp = () => crypto.randomInt(100000, 1000000).toString();

const getJwtSecret = () =>
  process.env.JWT_SECRET_KEY || process.env.JWT_SECRET;

const sendOtpEmail = async ({ email, otp, subject, purpose }) => {
  const text =
    purpose === "register"
      ? `Your account verification code is: ${otp}\nThis code expires in 10 minutes.`
      : `Your password reset code is: ${otp}\nThis code expires in 10 minutes.`;

  await sendEmail({ email, subject, text });
};


exports.sendRegisterOtp = async (req, res, next) => {
  try {
    const { username, password, phone } = req.body || {};
    const email = normalizeEmail(req.body?.email);

    if (!username || !email || !password) {
      return next(
        new AppError("username, email and password are required.", 400, "fail")
      );
    }

    const candidateUser = new User({
      username,
      email,
      password,
      ...(phone ? { phone } : {}),
      isVerified: false,
    });

    await candidateUser.validate();

    const existingUser = await User.findOne({ email });

    if (existingUser?.isVerified) {
      return next(
        new AppError("This email is already registered.", 409, "fail")
      );
    }

    const passwordHash = await bcryptjs.hash(password, 12);
    const userData = {
      username: candidateUser.username,
      email: candidateUser.email,
      passwordHash,
      ...(candidateUser.phone ? { phone: candidateUser.phone } : {}),
    };

    const otp = createOtp();
    const otpHash = await bcryptjs.hash(otp, 12);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_IN_MS);

    const otpRecord = await OTP.findOneAndUpdate(
      { email, purpose: "register" },
      {
        $set: {
          otp: otpHash,
          userData,
          expiresAt,
          attempts: 0,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    try {
      await sendOtpEmail({
        email,
        otp,
        subject: "Verify your Ecommerce account",
        purpose: "register",
      });
    } catch (error) {
      console.error("Send register OTP email error:", error.code || "", error.message);
      await OTP.deleteOne({ _id: otpRecord._id });
      return next(
        new AppError(
          "Unable to send the verification email. Please try again.",
          502,
          "error"
        )
      );
    }

    return res.status(200).json({
      success: true,
      message: "Verification code sent to your email.",
      expiresIn: "10 minutes",
    });
  } catch (error) {
    return next(error);
  }
};


exports.verifyOtpAndActivate = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp =
      req.body?.otp !== undefined && req.body?.otp !== null
        ? String(req.body.otp).trim()
        : "";

    if (!email || !/^\d{6}$/.test(otp)) {
      return next(
        new AppError("A valid email and 6-digit OTP are required.", 400, "fail")
      );
    }

    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      return next(
        new AppError("JWT_SECRET_KEY is not configured.", 500, "error")
      );
    }

    const otpRecord = await OTP.findOne({
      email,
      purpose: "register",
    });

    if (!otpRecord) {
      return next(
        new AppError("Invalid or expired verification code.", 400, "fail")
      );
    }

    if (otpRecord.expiresAt.getTime() <= Date.now()) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return next(new AppError("Verification code has expired.", 400, "fail"));
    }

    if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return next(
        new AppError(
          "Too many incorrect attempts. Request a new code.",
          429,
          "fail"
        )
      );
    }

    const isOtpValid = await bcryptjs.compare(otp, otpRecord.otp);

    if (!isOtpValid) {
      const updatedOtp = await OTP.findOneAndUpdate(
        {
          _id: otpRecord._id,
          attempts: { $lt: OTP_MAX_ATTEMPTS },
        },
        { $inc: { attempts: 1 } },
        { returnDocument: "after" }
      );

      if (updatedOtp && updatedOtp.attempts >= OTP_MAX_ATTEMPTS) {
        await OTP.deleteOne({ _id: otpRecord._id });
        return next(
          new AppError(
            "Too many incorrect attempts. Request a new code.",
            429,
            "fail"
          )
        );
      }

      return next(
        new AppError("The verification code is incorrect.", 400, "fail")
      );
    }

    if (
      !otpRecord.userData ||
      !otpRecord.userData.username ||
      !otpRecord.userData.passwordHash
    ) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return next(
        new AppError(
          "Registration data is missing. Please register again.",
          400,
          "fail"
        )
      );
    }

    const consumedOtp = await OTP.findOneAndDelete({
      _id: otpRecord._id,
      purpose: "register",
      expiresAt: { $gt: new Date() },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    });

    if (!consumedOtp) {
      return next(
        new AppError(
          "This code has already been used or has expired.",
          400,
          "fail"
        )
      );
    }

    const { username, passwordHash, phone } = consumedOtp.userData;

    let user = await User.findOne({ email });

    if (user?.isVerified) {
      return next(
        new AppError("This email is already verified.", 409, "fail")
      );
    }

    if (user) {
      user.username = username;
      user.password = passwordHash;
      user.phone = phone;
      user.isVerified = true;
      user.$locals.passwordIsHashed = true;
      await user.save();
    } else {
      user = new User({
        username,
        email,
        password: passwordHash,
        ...(phone ? { phone } : {}),
        isVerified: true,
      });

      user.$locals.passwordIsHashed = true;
      await user.save();
    }

    const token = jwt.sign(
      { id: user._id },
      jwtSecret,
      { expiresIn: process.env.JWT_EXPIRE || "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Email verified and account activated successfully.",
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return next(
        new AppError(
          "The username, email or phone number is already in use.",
          409,
          "fail"
        )
      );
    }

    return next(error);
  }
};

exports.sendResetOtp = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!email) {
      return next(new AppError("Email is required.", 400, "fail"));
    }

    const user = await User.findOne({ email });

    if (!user) {
      return next(new AppError("Email not found.", 404, "fail"));
    }

    const otp = createOtp();
    const otpHash = await bcryptjs.hash(otp, 12);

    await OTP.findOneAndUpdate(
      { email, purpose: "password-reset" },
      {
        $set: {
          otp: otpHash,
          userData: { userId: user._id },
          expiresAt: new Date(Date.now() + OTP_EXPIRES_IN_MS),
          attempts: 0,
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    try {
      await sendOtpEmail({
        email,
        otp,
        subject: "Your password reset code",
        purpose: "password-reset",
      });
    } catch (error) {
      console.error("Send reset OTP email error:", error.code || "", error.message);
      await OTP.deleteOne({ email, purpose: "password-reset" });
      return next(
        new AppError(
          "Unable to send the password reset email. Please try again.",
          502,
          "error"
        )
      );
    }

    return res.status(200).json({
      success: true,
      message: "Password reset code sent to your email.",
      expiresIn: "10 minutes",
    });
  } catch (error) {
    return next(error);
  }
};

exports.verifyResetOtp = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp =
      req.body?.otp !== undefined && req.body?.otp !== null
        ? String(req.body.otp).trim()
        : "";

    if (!email || !/^\d{6}$/.test(otp)) {
      return next(
        new AppError("A valid email and 6-digit OTP are required.", 400, "fail")
      );
    }

    const otpRecord = await OTP.findOne({
      email,
      purpose: "password-reset",
    });

    if (!otpRecord || otpRecord.expiresAt.getTime() <= Date.now()) {
      if (otpRecord) await OTP.deleteOne({ _id: otpRecord._id });
      return next(
        new AppError("Invalid or expired password reset code.", 400, "fail")
      );
    }

    if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return next(
        new AppError(
          "Too many incorrect attempts. Request a new code.",
          429,
          "fail"
        )
      );
    }

    const isOtpValid = await bcryptjs.compare(otp, otpRecord.otp);

    if (!isOtpValid) {
      const updatedOtp = await OTP.findOneAndUpdate(
        {
          _id: otpRecord._id,
          attempts: { $lt: OTP_MAX_ATTEMPTS },
        },
        { $inc: { attempts: 1 } },
        { returnDocument: "after" }
      );

      if (updatedOtp && updatedOtp.attempts >= OTP_MAX_ATTEMPTS) {
        await OTP.deleteOne({ _id: otpRecord._id });
        return next(
          new AppError(
            "Too many incorrect attempts. Request a new code.",
            429,
            "fail"
          )
        );
      }

      return next(
        new AppError("The verification code is incorrect.", 400, "fail")
      );
    }

    const consumedOtp = await OTP.findOneAndDelete({
      _id: otpRecord._id,
      purpose: "password-reset",
      expiresAt: { $gt: new Date() },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    });

    if (!consumedOtp) {
      return next(
        new AppError(
          "This code has already been used or has expired.",
          400,
          "fail"
        )
      );
    }

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully. You can now set a new password.",
      canSetPassword: true,
    });
  } catch (error) {
    return next(error);
  }
};
