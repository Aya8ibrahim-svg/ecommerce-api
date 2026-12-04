const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const {
  AddToCart,
  GetCart,
  UpdateQuantity,
  RemoveFromCart,
  ClearCart
} = require("../controllers/cart.controller");

router.get("/", protect, GetCart);
router.post("/items", protect, AddToCart);
router.patch("/items", protect, UpdateQuantity);
router.delete("/items/:productId", protect, RemoveFromCart);
router.delete("/clear", protect, ClearCart);

module.exports = router;