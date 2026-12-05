const express = require("express");
const router = express.Router();
const {
  getMyWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist
} = require("../controllers/wishlist.controller");
const {protect} = require("../middleware/auth");


router.use(protect);
router.get("/my", getMyWishlist);
router.post("/add/:productId", addToWishlist);
router.delete("/remove/:productId", removeFromWishlist);
router.delete("/clear", clearWishlist);

module.exports = router;
