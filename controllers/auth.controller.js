const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const User = require("../models/User");
const OTP = require("../models/OTP.model");
const ResetPasswordToken = require("../models/ResetPasswordToken");

const AppError = require("../utils/appError");
const sendEmail = require("../utils/email");
const asyncWrapper = require("../utils/asyncwrapper");

// Configuration

const OTP_EXPIRES_IN_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;
const RESET_TOKEN_EXPIRES_IN_MS = 5 * 60 * 1000;

const cookiesOption = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "Strict",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

// Shared Helpers

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const createOtp = () => crypto.randomInt(100000, 1000000).toString();

const createResetToken = () => crypto.randomBytes(32).toString("hex");
const hashValue = (value) => bcrypt.hash(value, 12);

const compareValue = (value, hashedValue) => bcrypt.compare(value, hashedValue);

const createAccessToken = (user) => {
  const secret = process.env.JWT_ACCESS_TOKEN;

  if (!secret) {
    throw new AppError("JWT secret is not configured.", 500, "error");
  }

  return jwt.sign({ id: user._id, role: user.role }, secret, {
    expiresIn: process.env.JWT_ACCESS_TOKEN_EXPIRE || "15m",
  });
};
const createRefreshToken = (user) => {
  const secret = process.env.JWT_REFRESH_TOKEN;

  if (!secret) {
    throw new AppError("JWT secret is not configured.", 500, "error");
  }

  return jwt.sign({ id: user._id }, secret, {
    expiresIn: process.env.JWT_ACCESS_REFRESH_EXPIRE || "7d",
  });
};

const sendError = (next, message, statusCode = 400, status = "fail") =>
  next(new AppError(message, statusCode, status));

const escapeHtml = (value = "") =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );

const sendOtpEmail = async ({ email, otp, purpose, username }) => {
  const isRegistration = purpose === "register";

  const subject = isRegistration
    ? "Verify your account"
    : "Password reset verification";

  const heading = isRegistration ? "Account verification" : "Password reset";

  const description = isRegistration
    ? "Use this code to verify your email address."
    : "Use this code to reset your password.";

  const safeUsername = username ? escapeHtml(username) : "";

  const text = `${
    isRegistration ? "Your account verification" : "Your password reset"
  } code is ${otp}. This code expires in 10 minutes.`;

  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6">
      <h2>${heading}</h2>
      ${safeUsername ? `<p>Hello ${safeUsername},</p>` : ""}
      <p>${description}</p>
      <p style="font-size:28px;font-weight:bold;letter-spacing:6px">
        ${otp}
      </p>
      <p>This code expires in 10 minutes.</p>
      <p>If you did not request this, you can ignore this email.</p>
    </div>
  `;

  await sendEmail({
    email,
    subject,
    text,
    html,
  });
};

// OTP Helpers

const verifyOtpCode = async ({ email, purpose, otp }) => {
  const otpRecord = await OTP.findOne({
    email,
    purpose,
  });

  if (!otpRecord) {
    throw new AppError("Invalid or expired verification code.", 400, "fail");
  }

  if (!otpRecord.expiresAt || otpRecord.expiresAt.getTime() <= Date.now()) {
    await OTP.deleteOne({ _id: otpRecord._id });

    throw new AppError("Verification code has expired.", 400, "fail");
  }

  if (otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
    await OTP.deleteOne({ _id: otpRecord._id });

    throw new AppError(
      "Too many incorrect attempts. Request a new code.",
      429,
      "fail",
    );
  }

  const isValid = await compareValue(otp, otpRecord.otp);

  if (!isValid) {
    const updatedOtp = await OTP.findOneAndUpdate(
      {
        _id: otpRecord._id,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: OTP_MAX_ATTEMPTS },
      },
      {
        $inc: { attempts: 1 },
      },
      {
        new: true,
      },
    );

    if (!updatedOtp || updatedOtp.attempts >= OTP_MAX_ATTEMPTS) {
      await OTP.deleteOne({ _id: otpRecord._id });

      throw new AppError(
        "Too many incorrect attempts. Request a new code.",
        429,
        "fail",
      );
    }

    throw new AppError("Incorrect verification code.", 400, "fail");
  }

  return otpRecord;
};

const consumeOtp = async ({ otpId, email, purpose, session }) => {
  const consumedOtp = await OTP.findOneAndDelete(
    {
      _id: otpId,
      email,
      purpose,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: OTP_MAX_ATTEMPTS },
    },
    { session },
  );

  if (!consumedOtp) {
    throw new AppError(
      "This verification code has already been used or expired.",
      400,
      "fail",
    );
  }

  return consumedOtp;
};

const getOtpCooldown = async ({ email, purpose }) => {
  const existingOtp = await OTP.findOne({
    email,
    purpose,
  });

  const lastSentAt = existingOtp?.updatedAt || existingOtp?.createdAt;

  if (
    lastSentAt &&
    Date.now() - new Date(lastSentAt).getTime() < RESEND_COOLDOWN_MS
  ) {
    throw new AppError(
      "Please wait before requesting another verification code.",
      429,
      "fail",
    );
  }
};

// 1. Register

exports.register = asyncWrapper(async (req, res, next) => {
  try {
    const { username, password, phone } = req.body || {};

    const email = normalizeEmail(req.body?.email);

    if (
      typeof username !== "string" ||
      !username.trim() ||
      !email ||
      typeof password !== "string" ||
      !password
    ) {
      return sendError(next, "Username, email and password are required.");
    }

    const normalizedUsername = username.trim().toLowerCase();

    const candidateUser = new User({
      username: normalizedUsername,
      email,
      password,
      ...(phone ? { phone } : {}),
      isVerified: false,
    });

    await candidateUser.validate();

    const existingEmailUser = await User.findOne({
      email,
    });

    if (existingEmailUser?.isVerified) {
      return sendError(next, "Email is already registered.", 409);
    }

    const existingUsernameUser = await User.findOne({
      username: normalizedUsername,
    });

    if (
      existingUsernameUser &&
      String(existingUsernameUser._id) !== String(existingEmailUser?._id || "")
    ) {
      return sendError(next, "Username is already taken.", 409);
    }

    await getOtpCooldown({
      email,
      purpose: "register",
    });

    // Hash password before storing it in OTP data.
    const passwordHash = await hashValue(password);

    const otp = createOtp();
    const otpHash = await hashValue(otp);

    const userData = {
      username: normalizedUsername,
      email,
      passwordHash,
      ...(candidateUser.phone ? { phone: candidateUser.phone } : {}),
    };

    const otpRecord = await OTP.findOneAndUpdate(
      {
        email,
        purpose: "register",
      },
      {
        $set: {
          otp: otpHash,
          userData,
          expiresAt: new Date(Date.now() + OTP_EXPIRES_IN_MS),
          attempts: 0,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    try {
      await sendOtpEmail({
        email,
        otp,
        purpose: "register",
        username: normalizedUsername,
      });
    } catch (emailError) {
      await OTP.deleteOne({
        _id: otpRecord._id,
      });
      console.log(emailError);

      return sendError(
        next,
        "Unable to send the verification email. Please try again.",
        502,
        "error",
      );
    }

    return res.status(200).json({
      success: true,
      message: "Verification code sent to your email.",
      expiresIn: "10 minutes",
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendError(next, "Email or username is already in use.", 409);
    }

    throw error;
  }
});

// 2. Verify Registration OTP

exports.verifyRegisterOtp = asyncWrapper(async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);

    const otp =
      req.body?.otp === undefined || req.body?.otp === null
        ? ""
        : String(req.body.otp).trim();

    if (!email || !/^\d{6}$/.test(otp)) {
      return sendError(next, "A valid email and 6-digit OTP are required.");
    }

    const otpRecord = await verifyOtpCode({
      email,
      purpose: "register",
      otp,
    });

    if (!otpRecord.userData?.username || !otpRecord.userData?.passwordHash) {
      await OTP.deleteOne({
        _id: otpRecord._id,
      });

      return sendError(
        next,
        "Registration data is missing. Please register again.",
      );
    }

    const session = await mongoose.startSession();

    let activatedUser;

    try {
      await session.withTransaction(async () => {
        const consumedOtp = await consumeOtp({
          otpId: otpRecord._id,
          email,
          purpose: "register",
          session,
        });

        const { username, passwordHash, phone } = consumedOtp.userData;

        const existingEmailUser = await User.findOne({
          email,
        }).session(session);

        if (existingEmailUser?.isVerified) {
          throw new AppError("This email is already verified.", 409, "fail");
        }

        const existingUsernameUser = await User.findOne({
          username,
        }).session(session);

        if (
          existingUsernameUser &&
          String(existingUsernameUser._id) !==
            String(existingEmailUser?._id || "")
        ) {
          throw new AppError("Username is already taken.", 409, "fail");
        }

        if (existingEmailUser) {
          activatedUser = existingEmailUser;

          activatedUser.username = username;
          activatedUser.password = passwordHash;

          if (phone !== undefined) {
            activatedUser.phone = phone;
          }

          activatedUser.isVerified = true;

          // Password is already hashed.
          activatedUser.$locals.passwordIsHashed = true;

          await activatedUser.save({ session });
        } else {
          activatedUser = new User({
            username,
            email,
            password: passwordHash,
            ...(phone ? { phone } : {}),
            isVerified: true,
          });

          activatedUser.$locals.passwordIsHashed = true;

          await activatedUser.save({ session });
        }
      });
    } finally {
      await session.endSession();
    }

    return res.status(200).json({
      success: true,
      message: "Email verified and account activated successfully.",
      user: {
        id: activatedUser._id,
        username: activatedUser.username,
        email: activatedUser.email,
        role: activatedUser.role,
        isVerified: activatedUser.isVerified,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendError(next, "Email or username is already in use.", 409);
    }

    throw error;
  }
});

// 3. Login

exports.login = asyncWrapper(async (req, res, next) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  if (!email || typeof password !== "string" || !password) {
    return sendError(next, "Email and password are required.");
  }

  const user = await User.findOne({ email }).select("+password +refreshTokens");

  if (!user) {
    return sendError(next, "Invalid email or password.", 401);
  }
  const isPasswordValid = await compareValue(password, user.password);

  if (!isPasswordValid) {
    return sendError(next, "Invalid email or password.", 401);
  }

  if (!user.isVerified) {
    return sendError(next, "Please verify your email first.", 403);
  }

  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);
  user.refreshTokens.push(refreshToken);
  await user.save();
  res.cookie("jwt", refreshToken, cookiesOption);

  return res.status(200).json({
    success: true,
    message: "Login successful.",
    accessToken,
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
    },
  });
});

// 4. Forgot Password

exports.forgotPassword = asyncWrapper(async (req, res, next) => {
  const email = normalizeEmail(req.body?.email);

  if (!email) {
    return sendError(next, "Email is required.");
  }

  const genericResponse = {
    success: true,
    message:
      "If an account with that email exists, a verification code has been sent.",
  };

  const user = await User.findOne({ email });

  // Prevent email enumeration.
  if (!user) {
    return res.status(200).json(genericResponse);
  }

  const previousResetOtp = await OTP.findOne({
    email,
    purpose: "password-reset",
  });

  const lastResetOtpSentAt =
    previousResetOtp?.updatedAt || previousResetOtp?.createdAt;

  if (
    lastResetOtpSentAt &&
    Date.now() - new Date(lastResetOtpSentAt).getTime() < RESEND_COOLDOWN_MS
  ) {
    return res.status(200).json(genericResponse);
  }

  const otp = createOtp();
  const otpHash = await hashValue(otp);

  const otpRecord = await OTP.findOneAndUpdate(
    {
      email,
      purpose: "password-reset",
    },
    {
      $set: {
        otp: otpHash,
        userData: { userId: user._id },
        expiresAt: new Date(Date.now() + OTP_EXPIRES_IN_MS),
        attempts: 0,
      },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  try {
    await sendOtpEmail({
      email,
      otp,
      purpose: "password-reset",
      username: user.username,
    });
  } catch (emailError) {
    await OTP.deleteOne({
      _id: otpRecord._id,
    });

    return sendError(
      next,
      "Unable to send the password reset email. Please try again.",
      502,
      "error",
    );
  }

  return res.status(200).json(genericResponse);
});

// 5. Verify Reset OTP

exports.verifyResetOtp = asyncWrapper(async (req, res, next) => {
  const email = normalizeEmail(req.body?.email);

  const otp =
    req.body?.otp === undefined || req.body?.otp === null
      ? ""
      : String(req.body.otp).trim();

  if (!email || !/^\d{6}$/.test(otp)) {
    return sendError(next, "A valid email and 6-digit OTP are required.");
  }

  const otpRecord = await verifyOtpCode({
    email,
    purpose: "password-reset",
    otp,
  });

  const userId = otpRecord.userData?.userId;

  if (!userId) {
    await OTP.deleteOne({
      _id: otpRecord._id,
    });

    return sendError(next, "Invalid password reset request.");
  }

  const resetToken = createResetToken();
  const tokenHashed = await hashValue(resetToken);

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const consumedOtp = await consumeOtp({
        otpId: otpRecord._id,
        email,
        purpose: "password-reset",
        session,
      });

      if (String(consumedOtp.userData?.userId || "") !== String(userId)) {
        throw new AppError("Invalid password reset request.", 400, "fail");
      }

      const userExists = await User.exists({
        _id: userId,
      }).session(session);

      if (!userExists) {
        throw new AppError("Invalid password reset request.", 400, "fail");
      }

      await ResetPasswordToken.deleteMany({ userId }, { session });

      const resetTokenRecord = new ResetPasswordToken({
        userId,
        tokenHashed,
        expiresAt: new Date(Date.now() + RESET_TOKEN_EXPIRES_IN_MS),
        useAt: null,
      });

      await resetTokenRecord.save({ session });
    });
  } finally {
    await session.endSession();
  }

  return res.status(200).json({
    success: true,
    message: "OTP verified successfully.",
    resetToken,
    expiresIn: "5 minutes",
  });
});

// 6. Reset Password

exports.resetPassword = asyncWrapper(async (req, res, next) => {
  const email = normalizeEmail(req.body?.email);

  const { resetToken, newPassword } = req.body || {};

  if (
    !email ||
    typeof resetToken !== "string" ||
    !resetToken ||
    typeof newPassword !== "string" ||
    !newPassword
  ) {
    return sendError(next, "Email, reset token and new password are required.");
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const user = await User.findOne({
        email,
      }).session(session);

      if (!user) {
        throw new AppError("Invalid or expired reset token.", 400, "fail");
      }

      const tokenRecord = await ResetPasswordToken.findOne({
        userId: user._id,
        useAt: null,
        expiresAt: { $gt: new Date() },
      })
        .select("+tokenHashed")
        .session(session);

      if (!tokenRecord) {
        throw new AppError("Invalid or expired reset token.", 400, "fail");
      }

      const isValidToken = await compareValue(
        resetToken,
        tokenRecord.tokenHashed,
      );

      if (!isValidToken) {
        throw new AppError("Invalid or expired reset token.", 400, "fail");
      }

      const consumedToken = await ResetPasswordToken.findOneAndUpdate(
        {
          _id: tokenRecord._id,
          useAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: { useAt: new Date() },
        },
        {
          new: true,
          session,
        },
      );

      if (!consumedToken) {
        throw new AppError("Reset token has already been used.", 400, "fail");
      }

      user.password = newPassword;

      // Revoke refresh tokens after password reset.
      user.refreshTokens = [];

      await user.save({ session });

      await ResetPasswordToken.deleteMany({ userId: user._id }, { session });
    });
  } finally {
    await session.endSession();
  }

  return res.status(200).json({
    success: true,
    message:
      "Password updated successfully. Please log in with your new password.",
  });
});

exports.refresh = asyncWrapper(async (req, res, next) => {
  const cookies = req.cookies;
  if (!cookies?.jwt) {
    throw new AppError(
      "Refresh token not provided. Please login again.",
      401,
      "fail",
    );
  }
  const refreshToken = cookies.jwt;
  const userCookie = await User.findOne({
    refreshTokens: refreshToken,
  });
  if (!userCookie) {
    throw new AppError(
      "Invalid or expired refresh session. Please login again.",
      403,
      "fail",
    );
  }
  jwt.verify(
    refreshToken,
    process.env.JWT_REFRESH_TOKEN,
    async (err, decoded) => {
      if (err) {
        console.log(err);
        return next(
          new AppError(
            "Invalid or expired refresh token. Please login again.",
            403,
            "fail",
          ),
        );
      }

      const userVerified = await User.findById(decoded.id);
      if (!userVerified) {
        next(new AppError("User not found. Please login again.", 404, "fail"));
      }

      if (userVerified._id.toString() !== userCookie._id.toString()) {
        next(
          new AppError("Session mismatch. Please login again.", 403, "fail"),
        );
      }

      const accessToken = jwt.sign(
        {
          _id: userVerified._id,
          role: userVerified.role,
        },
        process.env.JWT_ACCESS_TOKEN,
        { expiresIn: process.env.JWT_ACCESS_TOKEN_EXPIRE || "15m" },
      );

      res.status(200).json({
        status: "success",
        code: 200,
        message: "Session restored successfully",
        data: {
          user: userVerified,
          accessToken,
        },
      });
    },
  );
});
