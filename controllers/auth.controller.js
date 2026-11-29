const mongoose = require("mongoose");
const bcryptjs = require("bcryptjs");

const User = require("../models/User.js");
const ResetPassword = require("../models/ResetPasswordToken.js");
const AppError = require("../utils/appError.js");

const resetPassword = async (req, res, next) => {
  const { email, token, newPassword } = req.body;

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    // 1. Find user
    const user = await User.findOne({ email }).session(session);

    if (!user) {
      return next(new AppError("Please try again later", 400, "fail"));
    }

    // 2. Find active reset token
    const resetToken = await ResetPassword.findOne({
      userId: user._id,
      useAt: null,
      expiresAt: { $gt: new Date() },
    })
      .select("+tokenHashed")
      .session(session);
console.log(resetToken)
    if (!resetToken) {
      return next(new AppError("Invalid or expired token", 400, "fail"));
    }

    // 3. Verify token
    const isValidToken = await bcryptjs.compare(token, resetToken.tokenHashed);

    if (!isValidToken) {
      return res.status(400).json({
        status: "fail",
        message: "Invalid or expired token",
      });
    }

    // 4. Update password
    user.password = newPassword;
    await user.save({ session });

    // 5. Mark token as used
    resetToken.useAt = new Date();
    await resetToken.save({ session });

    // 6. Delete other reset tokens
    await ResetPassword.deleteMany(
      {
        userId: user._id,
        _id: { $ne: resetToken._id },
      },
      { session },
    );

    // 7. Commit transaction
    await session.commitTransaction();

    return res.status(200).json({
      status: "success",
      message: "Password updated successfully",
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    console.error(error);
    return next(new AppError(error?.message, 400, error?.status));
  } finally {
    await session.endSession();
  }
};

module.exports = {
  resetPassword,
};
