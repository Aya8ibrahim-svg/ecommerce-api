const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ResetPasswordToken=require("../models/ResetPasswordToken")
const AppError = require("../utils/appError");
const asyncwrapper = require("../utils/asyncwrapper");
//TODO :uncomment after sendEmail is merged
//const {sendEmail} = require('../utils/sendEmail');


const OTP_EXPIRE_MINUTES=5;
const RESEND_COOLDOWN_SEC = 60
function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
//POST /api/auth/forgotPassword/send-otp
exports.forgotPassword = asyncwrapper(async (req, res, next) => {
  const email = req.body.email?.trim().toLowerCase();

  if (!email) {
    return next(new AppError("Email is required", 400,"fail"));
  }

  const genericResponse = {
    status: "success",
    message:
      "If an account with that email exists, a verification code has been sent.",
  };

  const user = await User.findOne({ email });

  if (!user) {
    return res.status(200).json(genericResponse);
  }
  const lastToken = await ResetPasswordToken.findOne({ userId: user._id })
    .sort({ createdAt: -1 });

  if (lastToken?.createdAt && Date.now() - new Date(lastToken.createdAt).getTime() < RESEND_COOLDOWN_SEC * 1000) {
    return next(new AppError("Please wait before requesting a new code", 429, "fail"));
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const hashedOtp = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + OTP_EXPIRE_MINUTES * 60 * 1000);
 
  await ResetPasswordToken.deleteMany({userId:user._id})

  await ResetPasswordToken.create({
    userId:user._id,
    tokenHashed:hashedOtp,
    expiresAt,
  })
  
     const emailHtml = `
    <div style="font-family:Arial,sans-serif;line-height:1.6">
      <h2>Password Reset Code</h2>
      <p>Hello ${user.username},</p>
      <p>Use the following verification code to reset your password:</p>
      <p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#0d6efd">${otp}</p>
      <p>This code expires in ${OTP_EXPIRE_MINUTES} minutes.</p>
      <p>If you did not request this, you can ignore this email.</p>
    </div>`;

     try { 
    // TODO: uncomment after sendEmail is merged
     await sendEmail({
       to: user.email,
       subject: "Password Reset Code",
       html: emailHtml,
 });
  } catch (err) {
    await ResetPasswordToken.deleteMany({userId:user._id });
    return next(new AppError("Failed to send verification email", 500, "error"));
  }
    
   return res.status(200).json(genericResponse);

})
