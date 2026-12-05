const mongoose = require("mongoose");
const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");
const AppError = require("../utils/appError");
const asyncWrapper= require("../utils/asyncwrapper");

const MAX_WISHLIST_ITEMS = 50; 
const PRODUCT_FIELDS = "name price priceAfterDiscount imageCover stock isActive";

const getUserWishlist = (userId) =>
  Wishlist.findOne({ user: userId }).populate("products", PRODUCT_FIELDS);


//getMyWishlist
//GET/api/wishlists/my
const getMyWishlist = asyncWrapper(async (req, res, next) => {
  const wishlist = await getUserWishlist(req.user._id);
  const products = wishlist ? wishlist.products : [];

  return res.status(200).json({
    success: true,
    message: "Wishlist fetched successfully",
    data:{ 
        count:products.length,
        products,}
  });
});


//addToWishlist
//POST/api/wishlists/add/:productId
const addToWishlist = asyncWrapper(async (req, res, next) => {
  const { productId } = req.params;
  const userId = req.user._id;

  if (!mongoose.isValidObjectId(productId)) {
    return next(new AppError("Invalid product id", 400, "fail"));
  }

  const product = await Product.findOne({ _id: productId, isActive: true }).select("_id");
  if (!product) {
    return next(new AppError("Product not found", 404, "fail"));
  }

  const existing = await Wishlist.findOne({ user: userId }).select("products");
  if (existing) {
    if (existing.products.some((id) => id.equals(productId))) {
      return next(new AppError("Product already exists in wishlist", 409, "fail"));
    }
    if (existing.products.length >= MAX_WISHLIST_ITEMS) {
      return next(
        new AppError(`Wishlist can't be more than ${MAX_WISHLIST_ITEMS} products`, 400, "fail")
      );
    }
  }

  const addProduct = () =>
    Wishlist.findOneAndUpdate(
      { user: userId },
      { $addToSet: { products: productId } },
      { upsert: true, returnDocument: "after" }
    );

  try {
    await addProduct();
  } catch (err) {
    // طلبين متزامنين لأول مرة (E11000 بسبب unique على user) نعيد المحاولة مرة
    if (err.code !== 11000) throw err;
    await addProduct();
  }

  const wishlist = await getUserWishlist(userId);

  return res.status(201).json({
    success: true,
    message: "Product added to wishlist successfully",
    data: {
        count:wishlist.products.length, 
        products:wishlist.products,}
  });
});


//removeFromWishlist
//DELETE/api/wishlists/remove/:productId
const removeFromWishlist = asyncWrapper(async (req, res, next) => {
  const { productId } = req.params;
  const userId = req.user._id;

  if (!mongoose.isValidObjectId(productId)) {
    return next(new AppError("Invalid product id", 400, "fail"));
  }

  const existing = await Wishlist.findOne({ user: userId }).select("products");
  if (!existing) {
    return next(new AppError("Wishlist not found", 404, "fail"));
  }
  if (!existing.products.some((id) => id.equals(productId))) {
    return next(new AppError("Product is not in your wishlist", 404, "fail"));
  }

    await Wishlist.findOneAndUpdate({ user: userId }, { $pull: { products: productId } });

  const wishlist = await getUserWishlist(userId);

  return res.status(200).json({
    success: true,
    message: "Product removed from wishlist successfully",
    data:{
        count: wishlist.products.length,
        products: wishlist.products,}
  });
});


//clearWishlist
//DELETE/api/wishlists/clear
const clearWishlist = asyncWrapper(async (req, res, next) => {
  const result= await Wishlist.updateOne(
    { user: req.user._id }, 
    { $set: { products: [] } });

  const message = result.modifiedCount === 0
   ? "Wishlist was already empty" : "Wishlist cleared successfully";

  return res.status(200).json({
    success: true,
    message,
    data: {
        count: 0,
        products: [],}
  });
});

module.exports = {
  getMyWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
};


