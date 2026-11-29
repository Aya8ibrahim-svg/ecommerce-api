const validator = require("validator");
const mongoose = require("mongoose");
const bcryptjs = require("bcryptjs");

const Schema = mongoose.Schema;

const addressSchema = new Schema(
  {
    country: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    street: {
      type: String,
      trim: true,
    },
    building: {
      type: String,
      trim: true,
    },
    postalCode: {
      type: String,
      trim: true,
    },
    defaultAddress: {
      type: Boolean,
      default: false,
    },
  },
  { id: false },
);

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^[a-z0-9_.-]+$/,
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
      select: false,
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
      trim: true,
      sparse: true,
    },
    avatar: {
      type: String,
      default: "https://cdn-icons-png.flaticon.com/512/149/149871.png",
    },
    role: {
      type: String,
      default: "customer",
      enum: ["admin", "seller", "customer"],
    },
    address: [addressSchema],
    wishlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    isVerified: {
      type: Boolean,
      default: false,
    },
    refreshTokens: {
      type: [String],
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.pre("save", async function () {
  const user = this;

  if (!user.isModified("password")) return;

  // During OTP verification, passwordHash has already been generated with
  // bcrypt. Hashing it again would make the original password unusable.
  if (user.$locals.passwordIsHashed) return;

  user.password = await bcryptjs.hash(user.password, 12);
});

const User = mongoose.model("User", userSchema);

module.exports = User;
