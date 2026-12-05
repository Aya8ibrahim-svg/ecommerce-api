const Cart=require("../models/Cart")
const asyncWrapper=require("../utils/asyncwrapper")
const AppError=require("../utils/appError")

const AVAILABLE_COUPONS = {
    SAVE10: {
        discountType: "percentage",
        discountValue: 10
    },
    SAVE20: {
        discountType: "percentage",
        discountValue: 20
    },
    SAVE50: {
        discountType: "percentage",
        discountValue: 50
    },
    SAVE80: {
        discountType: "percentage",
        discountValue: 80
    },
    OFF50: {
        discountType: "fixed",
        discountValue: 50
    }
}

exports.applyCoupon=asyncWrapper(async(req,res)=>{
    const userId=String(req.user?._id || req.user?.id || "")
    if(!userId){
        throw new AppError("Unauthorized",401,"fail")
    } 
    const cart=await Cart.findOne({user:userId})
    if(!cart){
        throw new AppError("cart not found",404,"fail")
    }
    const {code}=req.body || {}
    if (typeof code!=="string" || !code.trim()) {
    throw new AppError("Coupon code is required", 400, "fail")
    }
    const normalizedCode=code.trim().toUpperCase()
    const isValid=Object.prototype.hasOwnProperty.call(AVAILABLE_COUPONS,normalizedCode)
    if(!isValid){
        throw new AppError("Invalid coupon code",400,"fail")
    }
    const couponDetails=AVAILABLE_COUPONS[normalizedCode]
    cart.coupon={
       code: normalizedCode,
       discountType: couponDetails.discountType,
        discountValue: couponDetails.discountValue
    }
    await cart.save()
    
    return res.status(200).json({
        success:true,
        message:"Coupon applied successfully",
        cart: cart.toJSON()
    })

})

exports.removeCoupon=asyncWrapper(async(req,res)=>{
    const userId=String(req.user?._id || req.user?.id || "")
    if(!userId){
        throw new AppError("Unauthorized",401,"fail")
    }
    const cart=await Cart.findOne({user:userId})
    if(!cart){
        throw new AppError("cart not found",404,"fail")
    }
    if (!cart.coupon) {
    throw new AppError("No coupon applied to this cart", 400, "fail")
    }
    cart.coupon=undefined
    await cart.save()
    return res.status(200).json({
        success:true,
        message:"Coupon removed successfully",
        cart:cart.toJSON()
    })
})
