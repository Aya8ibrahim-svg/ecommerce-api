const validator = require("validator");
const mongoose = require("mongoose");
const bcryptjs = require("bcryptjs");

const Schema = mongoose.Schema;
const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^[a-zA-Z0-9_.-]+$/,
      minlength: 3,
      maxlength: 30,
      lowercase: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      validate: (value) => {
        if (!validator.isEmail(value)) {
          throw new Error("Enter a valid email");
        }
      },
    },
    password: {
      type: String,
      required: true,
      trim: true,
      select: false,
      minlength: 8,
      validate: (value) => {
        const strongPassword = new RegExp(
          /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/,
        );
        if (!strongPassword.test(value)) {
          throw new Error(
            "Password must contain at least one uppercase letter, one lowercase letter, one number and one special character.",
          );
        }
      },
    },
    phone: {
      type: String,
      unique: true,
      trim: true,
    },
    avatar: {
      type: String,
    },
    role: {
      type: String,
      default: "customer",
      enum: ["admin", "seller", "customer"],
    },
    address: {
      type: [String],
    },
    wishlist: {
      type: [mongoose.Schema.Types.ObjectId],
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    refreshTokens: {
      type: [String],
      select: false,
    },
    resetPasswordToken: {
      type: String,
    },
    resetPasswordExpire: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);
userSchema.pre("save", async function () {
  const user = this;
  if (!user.isModified("password")) return;
  user.password = await bcryptjs.hash(user.password, 12);
});
const User = mongoose.model("User", userSchema);
module.exports = User;
