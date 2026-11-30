const mongoose = require("mongoose");
const bcryptjs = require("bcryptjs");

const resetPasswordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    tokenHashed: {
      type: String,
      required: true,
      select: false,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    useAt: {
      type: Date,
      default: null,
      
    },
    attempts:{
      type:Number,
      defult:0,
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

resetPasswordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const ResetPassword = mongoose.model("ResetPassword", resetPasswordSchema);

module.exports = ResetPassword;
