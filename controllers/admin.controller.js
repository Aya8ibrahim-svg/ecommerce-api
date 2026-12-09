const Cart = require("../models/Cart");
const Product = require("../models/Product") ;
const Wishlist = require("../models/Wishlist");
const asyncWrapper = require("../utils/asyncwrapper");

const getPagination = (query) =>{
    const page = parseInt(query.page,10) || 1;
    const limit =parseInt(query.limit,10) || 10;
    const skip = (page - 1) * limit;
    return { page,limit,skip};
}

//getAllCarts
//GET/api/admin/carts
const getAllCarts = asyncWrapper(async(req,res,next)=>{
    const {page,limit,skip} = getPagination(req.query);

    // Active cart = cart with at least one product
    const filter = {
        "items.0": { $exists: true }
    };

    const [carts,totalCarts] = await Promise.all([
        Cart.find(filter)
          .populate("user","username email")
          .populate("items.product","name price priceAfterDiscount imageCover images stock isActive")
          .sort({ updatedAt: -1 })
          .skip(skip)
          .limit(limit),
        Cart.countDocuments(filter),
    ]);

    return res.status(200).json({
        success: true,
        message:"All carts fetched successfully",
        data:{
            carts,
            pagination:{
                totalCarts,
                currentPage: page,
                limit,
                totalPages: Math.ceil(totalCarts / limit),
            }
           
        }
    })
    
})


//getAllWishlists
//GET/api/admin/wishlists
const getAllWishlists = asyncWrapper(async(req,res,next)=>{
    const {page,limit,skip} = getPagination(req.query);

    const [wishlists,totalWishlists] = await Promise.all([
        Wishlist.find()
          .populate("user","username email")
          .populate("products","name price priceAfterDiscount imageCover images stock isActive")
          .sort({ updatedAt: -1 })
          .skip(skip)
          .limit(limit),
        Wishlist.countDocuments(),
    ]);

    return res.status(200).json({
        success: true,
        message:"All wishlists fetched successfully",
        data:{
            wishlists,
            pagination:{
                totalWishlists,
                currentPage: page,
                limit,
                totalPages: Math.ceil(totalWishlists / limit),
            }
           
        }
    })
    
})


//getWishlistStats
//GET/api/admin/wishlists/stats
const getWishlistStats = asyncWrapper(async(req,res,next)=>{
    const stats= await Wishlist.aggregate([
        
        //separate each product id in the products array 
        {$unwind : "$products"},

        //group by product id and count how many items it appeares
        {$group :{
            _id:"$products",
            count:{$sum:1}
        }},

        //sort by count descending
        {$sort : {count:-1}},

        //lookup the product details from the products collection
        {$lookup :{
            from:Product.collection.name,
            localField:"_id",
            foreignField:"_id",
            as:"product"
        }},

        //convert the product array to a single object
        {$unwind : "$product"},

        //keep only the top 10 products
        {$limit : 10},

        //project the fields we want to return
        {$project : {
            _id:0,
            count:1,
            product:{
                _id:"$product._id",
                name:"$product.name",
                price:"$product.price",
                priceAfterDiscount:"$product.priceAfterDiscount",
                imageCover:"$product.imageCover",
                stock:"$product.stock",
                isActive:"$product.isActive"
            }
        }},

    ]);

    return res.status(200).json({
        success:true,
        message:"Top 10 wishlisted products fetched successfully",
        data:{
            products : stats,
        }
    });
});

module.exports = {
    getAllCarts,
    getAllWishlists,
    getWishlistStats
};