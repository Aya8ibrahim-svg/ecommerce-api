const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const resetPasswordTokenSchema = new Schema(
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
      unique: true,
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
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

resetPasswordTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });


const resetPasswordToken = mongoose.model(
  "PasswordResetToken",
  passwordResetTokenSchema,
);
module.exports = resetPasswordToken;
