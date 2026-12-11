const mongoose = require("mongoose");
const AppError = require("../utils/AppError");
const User = require("../models/User");
const asyncWrapper = require("../utils/asyncwrapper");

exports.getAllUsers = asyncWrapper(async (req, res) => {
    const users = await User.find();

    res.status(200).json({
        success: true,
        results: users.length,
        users,
    });
});


exports.getUserById = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError("Invalid user id", 400, "fail"));
    }

    const user = await User.findById(id);

    if (!user) {
        return next(new AppError("User not found", 404, "fail"));
    }

    res.status(200).json({
        success: true,
        user,
    });
});


exports.deleteUser = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError("Invalid user id", 400, "fail"));
    }

    if (String(req.user._id) === id) {
        return next(new AppError("You cannot delete your own account", 400, "fail"));
    }

    const user = await User.findByIdAndDelete(id);

    if (!user) {
        return next(new AppError("User not found", 404, "fail"));
    }

    res.status(200).json({
        success: true,
        message: "User deleted successfully",
    });
});

exports.addUser = asyncWrapper(async (req, res, next) => {
  const { username, email, password, phone, role } = req.body || {};

  if (!username || !email || !password) {
    return next(new AppError("Username, email and password are required", 400, "fail"));
  }

  const exists = await User.findOne({
    $or: [{ email: email.toLowerCase().trim() }, { username: username.toLowerCase().trim() }],
  });

  if (exists) {
    return next(new AppError("Email or username already exists", 409, "fail"));
  }

  try {
    const user = await User.create({
      username,
      email: email.toLowerCase().trim(),
      password,
      phone,
      role,
      isVerified: true,
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    res.status(201).json({
      success: true,
      message: "User created successfully",
      user: safeUser,
    });
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError("Email or username already exists", 409, "fail"));
    }
    throw error;
  }
});


exports.updateUser = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError("Invalid user id", 400, "fail"));
  }

  const { username, email, phone, role, isVerified } = req.body || {};

  if (String(req.user._id) === id && role && role !== "admin") {
    return next(new AppError("You cannot change your own role", 400, "fail"));
  }

  const user = await User.findById(id);

  if (!user) {
    return next(new AppError("User not found", 404, "fail"));
  }
const conditions = [];
if (email) conditions.push({ email: email.toLowerCase().trim() });
if (username) conditions.push({ username: username.toLowerCase().trim() });

if (conditions.length) {
  const exists = await User.findOne({ _id: { $ne: id }, $or: conditions });

  if (exists) {
    return next(new AppError("Email or username already exists", 409, "fail"));
  }
}
  if (username !== undefined) user.username = username;
  if (email !== undefined) user.email = email.toLowerCase().trim();
  if (phone !== undefined) user.phone = phone;
  if (role !== undefined) user.role = role;
  if (isVerified !== undefined) user.isVerified = isVerified;

  await user.save();

  res.status(200).json({
    success: true,
    message: "User updated successfully",
    user,
  });
});