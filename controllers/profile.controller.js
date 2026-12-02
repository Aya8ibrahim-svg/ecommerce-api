const bcrypt = require("bcryptjs");

const User = require("../models/User");
const asyncWrapper = require("../utils/asyncWrapper");

// Shared Helpers

const getUserId = (user) => String(user?._id || user?.id || "");

const sendError = (res, message, statusCode = 400) =>
  res.status(statusCode).json({
    success: false,
    message,
  });

const sanitizeUser = (user) => {
  const safeUser = user.toObject();

  delete safeUser.password;
  delete safeUser.refreshTokens;
  delete safeUser.__v;

  return safeUser;
};

// 1. Get Profile

exports.getProfile = asyncWrapper(async (req, res) => {
  const userId = getUserId(req.user);

  if (!userId) {
    return sendError(res, "Unauthorized.", 401);
  }

  const user = await User.findById(userId);

  if (!user) {
    return sendError(res, "User not found.", 404);
  }

  return res.status(200).json({
    success: true,
    user: sanitizeUser(user),
  });
});

// 2. Update Profile

exports.updateProfile = asyncWrapper(async (req, res) => {
  const { id: targetUserId } = req.params;

  const currentUserId = getUserId(req.user);

  const isOwner = currentUserId === String(targetUserId);

  const isAdmin = req.user?.role === "admin";

  if (!isOwner && !isAdmin) {
    return sendError(res, "Not allowed.", 403);
  }

  const user = await User.findById(targetUserId);

  if (!user) {
    return sendError(res, "User not found.", 404);
  }

  // Whitelisted fields only.
  const allowedFields = ["username", "phone", "avatar", "address"];

  // Email changes require a separate verification process.
  // role, password, isVerified and refreshTokens
  // must never be updated through this endpoint.

  for (const field of allowedFields) {
    if (req.body?.[field] !== undefined) {
      user[field] = req.body[field];
    }
  }

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      return sendError(res, "Email or username is already in use.", 409);
    }

    throw error;
  }

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    user: sanitizeUser(user),
  });
});

// 3. Change Password

exports.changePassword = asyncWrapper(async (req, res) => {
  const { id: targetUserId } = req.params;

  const currentUserId = getUserId(req.user);

  // Only the account owner can change their password.
  if (currentUserId !== String(targetUserId)) {
    return sendError(res, "You can only change your own password.", 403);
  }

  const { currentPassword, newPassword } = req.body || {};

  if (
    typeof currentPassword !== "string" ||
    !currentPassword ||
    typeof newPassword !== "string" ||
    !newPassword
  ) {
    return sendError(res, "Current password and new password are required.");
  }

  const user = await User.findById(targetUserId).select("+password");

  if (!user) {
    return sendError(res, "User not found.", 404);
  }

  const isCurrentPasswordValid = await bcrypt.compare(
    currentPassword,
    user.password,
  );

  if (!isCurrentPasswordValid) {
    return sendError(res, "Current password is incorrect.", 401);
  }

  user.password = newPassword;

  // Revoke refresh tokens after password change.
  user.refreshTokens = [];

  await user.save();

  return res.status(200).json({
    success: true,
    message: "Password changed successfully.",
  });
});
