
const express = require("express");

const router = express.Router();

const {
  getProfile,
  updateProfile,
  changePassword,
} = require("../controllers/profile.controller");

const { protect } = require("../middleware/auth");

// Get current user's profile
router.get("/profile", protect, getProfile);

// Update user profile
router.patch("/profile/:id", protect, updateProfile);

// Change user password
router.patch("/profile/:id/change-password", protect, changePassword);

module.exports = router;
