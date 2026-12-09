const express = require("express");
const { protect } = require("../middleware/auth");
const adminOnly = require("../middleware/adminOnly");
const { getAllUsers, getUserById, deleteUser, addUser, updateUser } = require("../controllers/user.controller");
const router = express.Router();

router.get("/all", protect, adminOnly, getAllUsers);
router.get("/:id", protect, adminOnly, getUserById);
router.delete("/:id", protect, adminOnly, deleteUser);
router.post("/add", protect, adminOnly, addUser);
router.patch("/:id", protect, adminOnly, updateUser);

module.exports = router;