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
  removeCoupon,
} = require("../controllers/cart.controller");

router.use(protect);

router.get("/mycart", GetCart);
router.post("/items", validate(itemBody), AddToCart);
router.patch("/items", validate(itemBody), UpdateQuantity);
router.delete(
  "/items/:productId",
  validate(itemParams, "params"),
  RemoveFromCart,
);
router.delete("/clear", ClearCart);
router.post("/coupon", applyCoupon);
router.delete("/coupon", removeCoupon);

module.exports = router;
