const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    otp: {
      type: String,
      required: true,
    },
    
    userData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    purpose: {
      type: String,
      enum: ["register", "password-reset"],
      default: "register",
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

otpSchema.index({ email: 1, purpose: 1 }, { unique: true });

const OTP = mongoose.model("OTP", otpSchema);

module.exports = OTP;
