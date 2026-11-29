const express = require('express');
const router = express.Router();

const {
  sendRegisterOtp,
  verifyOtpAndActivate,
  sendResetOtp,
  verifyResetOtp
} = require('../controllers/auth');

// @desc    Send OTP for registration
// @route   POST /auth/register/send-otp
// @access  Public
router.post('/register/send-otp', sendRegisterOtp);

// @desc    Verify OTP and activate account
// @route   POST /auth/verify-otp
// @access  Public
router.post('/verify-otp', verifyOtpAndActivate);

// @desc    Send OTP for password reset
// @route   POST /auth/forgot-password/send-otp
// @access  Public
router.post('/forgot-password/send-otp', sendResetOtp);

// @desc    Verify reset OTP and allow password change
// @route   POST /auth/forgot-password/verify-otp
// @access  Public
router.post('/forgot-password/verify-otp', verifyResetOtp);

module.exports = router;