const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const {validateAddToCart, validateUpdateCartItem, validateApplyCoupon} = require("../validation/cart.validation");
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
router.post("/items", validateAddToCart, AddToCart);
router.patch("/items", validateUpdateCartItem, UpdateQuantity);
router.delete("/items/:productId",RemoveFromCart);
router.delete("/clear", ClearCart);
router.post("/coupon", validateApplyCoupon, applyCoupon);
router.delete("/coupon", removeCoupon);

module.exports = router;
