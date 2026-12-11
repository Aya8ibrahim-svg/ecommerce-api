const express= require("express");
const router = express.Router();
const {protect}= require("../middleware/auth");
const adminOnly= require("../middleware/adminOnly");
const validate= require("../middleware/validate");
const {adminPaginationSchema}= require("../validation/admin.validation");

const{
    getAllCarts,
    getAllWishlists,
    getWishlistStats}= require("../controllers/admin.controller");

router.use(protect, adminOnly);

router.get("/carts",validate(adminPaginationSchema,"query"),getAllCarts);
router.get("/wishlists",validate(adminPaginationSchema,"query"),getAllWishlists);
router.get("/wishlists/stats",getWishlistStats);

module.exports= router;
