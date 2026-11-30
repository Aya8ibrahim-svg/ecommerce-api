const User = require("../models/User");
const bcryptjs = require("bcryptjs");
////////////////////////////////////////////////(getProfile)
const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};
/////////////////////////////////////////////////(update)
const updateProfile = async (req, res, next) => {
  try {
    const {id:userId} = req.params;

    if (req.user && req.user.id !== userId && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not allowed" });
    }

    const { username, email, phone, avatar, address } = req.body;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (username !== undefined) user.username = username;
    if (email !== undefined) user.email = email;
    if (phone !== undefined) user.phone = phone;
    if (avatar !== undefined) user.avatar = avatar;
    if (address !== undefined) user.address = address;
    await user.save();

    return res.status(200).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    next(error);
  }
};
////////////////////////////////(changePassword)
 const changePassword = async (req, res, next) => {
  try {
    const {id:userId} = req.params;

    if (req.user && req.user.id !== userId && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not allowed" });
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required",
      });
    }

 const user = await User.findById(userId).select("+password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcryptjs.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }
    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};