const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { itemBody, itemParams } = require("../validation/cart.validator");
const {
  AddToCart,
  GetCart,
  UpdateQuantity,
  RemoveFromCart,
  ClearCart,
  applyCoupon,
  removeCoupon
} = require("../controllers/cart.controller");

router.get("/", protect, GetCart);
router.post("/items", protect, validate(itemBody), AddToCart);
router.patch("/items", protect, validate(itemBody), UpdateQuantity);
router.delete("/items/:productId", protect, validate(itemParams, "params"), RemoveFromCart);
router.delete("/clear", protect, ClearCart);
router.post("/coupon",protect,applyCoupon)
router.delete("/coupon",protect,removeCoupon)

module.exports=router
