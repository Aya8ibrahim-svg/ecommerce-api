const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [50, "Category name cannot exceed 50 characters"],
    },
    slug: {
      type: String,
      required: [true, "Category slug is required"],
      unique: true,
      trim: true,
      lowercase:true
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Category description cannot exceed 500 characters"]

    },

    image: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: function (value){
          if(!value) return true;

          try{
            const url = new URL(value)
            return ["http:" , "https:"].includes(url.protocol)
          }catch {
            return false;

          }
        },
        message: "Category image must be a valid URL"
      }
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const Category = mongoose.model("Category", categorySchema);

module.exports = Category;