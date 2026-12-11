const express = require("express");
const { rateLimit } = require("express-rate-limit");

const router = express.Router();

// Controllers
const {
  register,
  verifyRegisterOtp,
  login,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  refresh,
} = require("../controllers/auth.controller");

// Validation
const { validateRegister } = require("../validation/registerValidation");

// Rate limiter
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    status: "fail",
    message: "Too many requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Registration
router.post("/register/send-otp", otpLimiter, validateRegister, register);

router.post("/register/verify-otp", otpLimiter, verifyRegisterOtp);

// Login
router.post("/login", otpLimiter, login);

// Password Reset
router.post("/forgot-password/send-otp", otpLimiter, forgotPassword);

router.post("/forgot-password/verify-otp", otpLimiter, verifyResetOtp);

router.post("/reset-password", otpLimiter, resetPassword);

router.get("/refresh", refresh);

module.exports = router;
