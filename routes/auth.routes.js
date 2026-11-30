const express = require("express");
const {rateLimit}  = require("express-rate-limit");
const router = express.Router();

const  {forgotPassword}  = require("../controllers/auth.controller");
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { status: "fail", message: "Too many requests, try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});
router.post("/forgotPassword/send-otp",otpLimiter, forgotPassword);

module.exports = router;
