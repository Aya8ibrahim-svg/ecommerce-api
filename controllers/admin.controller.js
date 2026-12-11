const Cart = require("../models/Cart");
const Product = require("../models/Product") ;
const Wishlist = require("../models/Wishlist");
<<<<<<< HEAD
const Order = require("../models/Order");
const User = require("../models/User");
=======
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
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

<<<<<<< HEAD
const getDashboardStats = asyncWrapper(async (req, res, next) => {
  const now = new Date();
  const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    revenueStats,
    ordersByStatus,
    topProducts,
    dailyRevenue,
    recentOrders,
    totalCustomers,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalPrice" },
          currentMonthRevenue: {
            $sum: {
              $cond: [{ $gte: ["$createdAt", startOfCurrentMonth] }, "$totalPrice", 0],
            },
          },
          lastMonthRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$createdAt", startOfLastMonth] },
                    { $lt: ["$createdAt", startOfCurrentMonth] },
                  ],
                },
                "$totalPrice",
                0,
              ],
            },
          },
        },
      },
    ]),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          name: { $first: "$items.name" },
          unitsSold: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { unitsSold: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo }, status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          revenue: { $sum: "$totalPrice" },
          ordersCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(5).populate("user", "username email"),
    User.countDocuments({ role: "customer" }),
  ]);

  const rev = revenueStats[0] || {
    totalRevenue: 0,
    currentMonthRevenue: 0,
    lastMonthRevenue: 0,
  };

  const growthPercentage =
    rev.lastMonthRevenue > 0
      ? Number((((rev.currentMonthRevenue - rev.lastMonthRevenue) / rev.lastMonthRevenue) * 100).toFixed(2))
      : rev.currentMonthRevenue > 0
        ? 100
        : 0;

  return res.status(200).json({
    message: "Admin dashboard stats fetched successfully",
    data: {
      revenue: {
        total: rev.totalRevenue,
        currentMonth: rev.currentMonthRevenue,
        lastMonth: rev.lastMonthRevenue,
        monthOverMonthGrowth: growthPercentage,
      },
      ordersByStatus,
      topProducts,
      dailyRevenueLast7Days: dailyRevenue,
      recentOrders,
      totalCustomers,
    },
  });
});

module.exports = {
    getAllCarts,
    getAllWishlists,
    getWishlistStats,
    getDashboardStats
=======
module.exports = {
    getAllCarts,
    getAllWishlists,
    getWishlistStats
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
};