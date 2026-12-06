const CartModel = require('../models/Cart');
const ProductModel = require('../models/Product');
const asyncWrapper=require("../utils/asyncwrapper")
const AppError=require("../utils/AppError")

const MAX_QUANTITY = 99;

// the price the customer actually pays for one unit
const effectivePrice = (product) => product.priceAfterDiscount ?? product.price;

// returns the user's cart, or an empty (unsaved) one
const findOrBuildCart = async (userId) =>
    (await CartModel.findOne({ user: userId })) ||
    new CartModel({ user: userId, items: [] });

const handleError = (e, res, next) => {
    if (e.name === 'ValidationError') {
        return res.status(400).json({ status: 400, message: e.message });
    }
    next(e); // everything else goes to errorHandler
};

// Get the current user's cart, or an empty one if it doesn't exist
const GetCart = async (req, res, next) => {
    try {
        const cart = await findOrBuildCart(req.user._id);
        res.status(200).json({
            status: 200,
            message: 'Cart retrieved successfully',
            data: cart
        });
    } catch (e) {
        handleError(e, res, next);
    }
};

// Add a product to the current user's cart
const AddToCart = async (req, res, next) => {
    try {
        const { productId, quantity } = req.body;

        const product = await ProductModel.findById(productId);
        if (!product || !product.isActive) {
            return res.status(404).json({ status: 404, message: 'Product not found.' });
        }

        if (product.stock < 1) {
            return res.status(400).json({ status: 400, message: 'Product is out of stock.' });
        }

        const cart = await findOrBuildCart(req.user._id);
        const existing = cart.items.find(
            (i) => i.product.toString() === productId
        );

        const newQuantity = (existing ? existing.quantity : 0) + quantity;
        if (newQuantity > MAX_QUANTITY || newQuantity > product.stock) {
            return res.status(400).json({
                status: 400,
                message: `Only ${product.stock} item(s) available.`
            });
        }

        if (existing) {
            existing.quantity = newQuantity;
            existing.name = product.name;
            existing.price = effectivePrice(product); 
            existing.image = product.imageCover || product.images?.[0];
        } else {
            cart.items.push({
                product: product._id,
                name: product.name,
                price: effectivePrice(product),
                image: product.imageCover || product.images?.[0],
                quantity
            });
        }

        await cart.save();
        res.status(200).json({
            status: 200,
            message: 'Item added to cart successfully',
            data: cart
        });
    } catch (e) {
        handleError(e, res, next);
    }
};

// Update the quantity of a product in the current user's cart
const UpdateQuantity = async (req, res, next) => {
    try {
        const { productId, quantity } = req.body;

        const cart = await CartModel.findOne({ user: req.user._id });
        const item = cart?.items.find((i) => i.product.toString() === productId);
        if (!item) {
            return res.status(404).json({ status: 404, message: 'Item not found in cart.' });
        }

        const product = await ProductModel.findById(productId);
        if (!product || !product.isActive) {
            return res.status(400).json({
                status: 400,
                message: 'This product is no longer available. Remove it from the cart.'
            });
        }

        if (quantity > product.stock) {
            return res.status(400).json({
                status: 400,
                message: `Only ${product.stock} item(s) available.`
            });
        }

        item.quantity = quantity; 
        item.price = effectivePrice(product); 
        await cart.save();

        res.status(200).json({
            status: 200,
            message: 'Quantity updated successfully',
            data: cart
        });
    } catch (e) {
        handleError(e, res, next);
    }
};

// Remove a product from the current user's cart
const RemoveFromCart = async (req, res, next) => {
    try {
        const { productId } = req.params;

        const cart = await CartModel.findOne({ user: req.user._id });
        if (!cart) {
            return res.status(404).json({ status: 404, message: 'Cart not found.' });
        }

        const before = cart.items.length;
        cart.items = cart.items.filter((i) => i.product.toString() !== productId);
        if (cart.items.length === before) {
            return res.status(404).json({ status: 404, message: 'Item not found in cart.' });
        }

        if (cart.items.length === 0) cart.coupon = undefined; 
        await cart.save();

        res.status(200).json({
            status: 200,
            message: 'Item removed from cart successfully',
            data: cart
        });
    } catch (e) {
        handleError(e, res, next);
    }
};

// Clear the current user's cart
const ClearCart = async (req, res, next) => {
    try {
        const cart = await findOrBuildCart(req.user._id);
        if (!cart.isNew) {
            cart.items = [];
            cart.coupon = undefined;
            await cart.save();
        }

        res.status(200).json({
            status: 200,
            message: 'Cart cleared successfully',
            data: cart
        });
    } catch (e) {
        handleError(e, res, next);
    }
};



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

const applyCoupon=asyncWrapper(async(req,res)=>{
    const userId=String(req.user?._id || req.user?.id || "")
    if(!userId){
        throw new AppError("Unauthorized",401,"fail")
    } 
    const cart=await CartModel.findOne({user:userId})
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

const removeCoupon=asyncWrapper(async(req,res)=>{
    const userId=String(req.user?._id || req.user?.id || "")
    if(!userId){
        throw new AppError("Unauthorized",401,"fail")
    }
    const cart=await CartModel.findOne({user:userId})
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


module.exports = { 
    GetCart,
    AddToCart, 
    UpdateQuantity, 
    RemoveFromCart, 
    ClearCart,
    applyCoupon,
    removeCoupon
};