const mongoose = require("mongoose");

const wishlistSchema = new mongoose.Schema(
  {
    user:{
      type:mongoose.Schema.Types.ObjectId,
      ref:"User",
      required:true,
      unique:true
    },
    products:{
      type:[mongoose.Schema.Types.ObjectId],
      ref:"Product",
      validate:
        {
          validator:function(val){
            return val.length <= 50;
          },
          message:'Wishlist cannot exceed 50 products'
        }
    }
   
  },
  {
    timestamps:true
  }
);


const Wishlist = mongoose.model('Wishlist', wishlistSchema);
module.exports = Wishlist;
