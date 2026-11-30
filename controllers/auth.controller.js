const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require("mongoose");
const User = require('../models/User');
const ResetPasswordToken = require("../models/ResetPasswordToken");
const AppError = require("../utils/appError");
const asyncwrapper = require("../utils/asyncwrapper");
const  sendEmail  = require('../utils/email');

const OTP_EXPIRE_MINUTES = 5;
const RESEND_COOLDOWN_SEC = 60;

function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

exports.forgotPassword = asyncwrapper(async (req, res, next) => {
  const email = req.body.email?.trim().toLowerCase();

  if (!email) {
    return next(new AppError("Email is required", 400, "fail"));
  }
  if (!isValidEmail(email)) {
  return next(new AppError("Please provide a valid email", 400, "fail"));
}

  const genericResponse = {
    status: "success",
    message: "If an account with that email exists, a verification code has been sent."
  };

  const user = await User.findOne({ email });

  if (!user) {
    return res.status(200).json(genericResponse);
  }

  const lastToken = await ResetPasswordToken.findOne({ userId: user._id })
    .sort({ createdAt: -1 });

  if (
    lastToken?.createdAt &&
    Date.now() - new Date(lastToken.createdAt).getTime() < RESEND_COOLDOWN_SEC * 1000
  ) {
    return next(new AppError("Please wait before requesting a new code", 429, "fail"));
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const hashedOtp = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + OTP_EXPIRE_MINUTES * 60 * 1000);

  await ResetPasswordToken.deleteMany({ userId: user._id });

  await ResetPasswordToken.create({
    userId: user._id,
    tokenHashed: hashedOtp,
    expiresAt
  });

  const emailHtml = `
    <div style="font-family:Arial,sans-serif;line-height:1.6">
      <h2>Password Reset Code</h2>
      <p>Hello ${user.username},</p>
      <p>Use the following verification code to reset your password:</p>
      <p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#0d6efd">${otp}</p>
      <p>This code expires in ${OTP_EXPIRE_MINUTES} minutes.</p>
      <p>If you did not request this, you can ignore this email.</p>
    </div>`;

  try {
    await sendEmail({
      email: user.email,
      subject: "Password Reset Code",
      text: `Your password reset code is ${otp}. It expires in ${OTP_EXPIRE_MINUTES} minutes.`,
      html: emailHtml
    });
  } catch (err) {
    await ResetPasswordToken.deleteMany({ userId: user._id });
    return next(new AppError("Failed to send verification email", 500, "error"));
  }

  return res.status(200).json(genericResponse);
});

exports.resetPassword = async (req, res, next) => {
  const { email, token, newPassword } = req.body;

  if (!email || !token || !newPassword) {
    return next(
      new AppError("Email, token and new password are required", 400, "fail")
    );
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).session(session);

    if (!user) {
      await session.abortTransaction();
      return next(new AppError("Invalid or expired token", 400, "fail"));
    }

    const resetToken = await ResetPasswordToken.findOne({
      userId: user._id,
      useAt: null,
      expiresAt: { $gt: new Date() }
    })
      .select("+tokenHashed")
      .session(session);

    if (!resetToken) {
      await session.abortTransaction();
      return next(new AppError("Invalid or expired token", 400, "fail"));
    }

    const isValidToken = await bcrypt.compare(token, resetToken.tokenHashed);

if (!isValidToken) {
  resetToken.attempts = (resetToken.attempts || 0) + 1;

  if (resetToken.attempts >= 5) {
    await ResetPasswordToken.deleteOne(
      { _id: resetToken._id },
      { session }
    );
  } else {
    await resetToken.save({ session });
  }

  await session.commitTransaction();

  return next(
    new AppError("Invalid or expired token", 400, "fail")
  );
}

    user.password = newPassword;
    await user.save({ session });

    resetToken.useAt = new Date();
    await resetToken.save({ session });

    await ResetPasswordToken.deleteMany(
      {
        userId: user._id,
        _id: { $ne: resetToken._id }
      },
      { session }
    );

    await session.commitTransaction();

    return res.status(200).json({
      status: "success",
      message: "Password updated successfully"
    });

  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    return next(error);

  } finally {
    await session.endSession();
  }
};
