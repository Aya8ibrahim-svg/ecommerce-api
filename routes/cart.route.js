const express=require("express")
const router=express.Router()
const {protect}=require("../middleware/auth")
const {applyCoupon, removeCoupon}=require("../controllers/cart.controller")

router.post("/coupon",protect,applyCoupon)

router.delete("/coupon",protect,removeCoupon)

module.exports=router