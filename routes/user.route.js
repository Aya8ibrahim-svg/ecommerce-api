const express = require("express");
const { protect } = require("../middleware/auth");
const adminOnly = require("../middleware/adminOnly");
const validate = require("../middleware/validate");
const { addUserSchema, updateUserSchema, userIdSchema } = require("../validation/user.validation");
const { getAllUsers, getUserById, deleteUser, addUser, updateUser } = require("../controllers/user.controller");

const router = express.Router();

router.post("/add", protect, adminOnly, validate(addUserSchema), addUser);
router.get("/all", protect, adminOnly, getAllUsers);
router.get("/:id", protect, adminOnly, validate(userIdSchema, "params"), getUserById);
router.patch("/:id", protect, adminOnly, validate(userIdSchema, "params"), validate(updateUserSchema), updateUser);
router.delete("/:id", protect, adminOnly, validate(userIdSchema, "params"), deleteUser);

module.exports = router;