const express = require("express");

const router = express.Router();

const {
  getProfile,
  updateProfile,
  changePassword,
} = require("../../controllers/profile.controller");

const { protect } = require("../../middleware/auth");

router.use(protect);

router.get("/profile", getProfile);

router.patch("/profile/:id", updateProfile);

router.patch("/profile/:id/change-password", changePassword);

module.exports = router;
