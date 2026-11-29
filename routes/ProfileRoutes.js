const express = require("express");
const router = express.Router();
const { getProfile, updateProfile,changePassword,} = require("../controllers/ProfileController");
////
router.get("/auth/me", getProfile);
router.patch("/users/:id", updateProfile);
router.patch("/users/:id/change-password", changePassword);

module.exports = router;
