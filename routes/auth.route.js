const express = require("express");
const { resetPassword } = require("../controllers/auth.controller");
const authRouter = express.Router();

authRouter.post("/reset-password", resetPassword);

module.exports = authRouter;
