const express = require("express");
const router = express.Router();
const { getProfile, updateProfile,changePassword,} = require("../controllers/ProfileController");
const { protect } = require("../middleware/auth");
////
router.get("/auth/me", protect, getProfile);
router.patch("/users/:id",protect, updateProfile);
router.patch("/users/:id/change-password",protect , changePassword);

module.exports = router;
