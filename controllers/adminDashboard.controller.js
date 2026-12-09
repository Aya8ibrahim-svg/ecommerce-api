const Order = require('../models/Order');
const User = require('../models/User');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');

const getDashboardStats = async (req, res, next) => {
  try {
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
        { $match: { status: { $ne: 'cancelled' } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalPrice' },
            currentMonthRevenue: {
              $sum: {
                $cond: [{ $gte: ['$createdAt', startOfCurrentMonth] }, '$totalPrice', 0],
              },
            },
            lastMonthRevenue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $gte: ['$createdAt', startOfLastMonth] },
                      { $lt: ['$createdAt', startOfCurrentMonth] },
                    ],
                  },
                  '$totalPrice',
                  0,
                ],
              },
            },
          },
        },
      ]),

      Order.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),

      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            name: { $first: '$items.name' },
            unitsSold: { $sum: '$items.quantity' },
            revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          },
        },
        { $sort: { unitsSold: -1, revenue: -1 } },
        { $limit: 5 },
      ]),

      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysAgo },
            status: { $ne: 'cancelled' },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            revenue: { $sum: '$totalPrice' },
            ordersCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('user', 'username email'),

      User.countDocuments({ role: 'customer' }),
    ]);

    const rev = revenueStats[0] || {
      totalRevenue: 0,
      currentMonthRevenue: 0,
      lastMonthRevenue: 0,
    };

    const growthPercentage =
      rev.lastMonthRevenue > 0
        ? Number(
            (
              ((rev.currentMonthRevenue - rev.lastMonthRevenue) /
                rev.lastMonthRevenue) *
              100
            ).toFixed(2)
          )
        : rev.currentMonthRevenue > 0
          ? 100
          : 0;

    return res.status(200).json({
      message: 'Admin dashboard stats fetched successfully',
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
  } catch (error) {
    return next(error);
  }
};

const getAllCarts = async (req, res, next) => {
  try {
    const carts = await Cart.find({ 'items.0': { $exists: true } })
      .populate('user', 'username email')
      .populate('items.product', 'name price imageCover');

    return res.status(200).json({
      message: 'Active carts fetched successfully',
      count: carts.length,
      data: carts,
    });
  } catch (error) {
    return next(error);
  }
};

const getAllWishlists = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [wishlists, total] = await Promise.all([
      Wishlist.find()
        .populate('user', 'username email')
        .skip(skip)
        .limit(limit),
      Wishlist.countDocuments(),
    ]);

    return res.status(200).json({
      message: 'Wishlists fetched successfully',
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      data: wishlists,
    });
  } catch (error) {
    return next(error);
  }
};

const getWishlistStats = async (req, res, next) => {
  try {
    const topWishlisted = await Wishlist.aggregate([
      { $unwind: '$products' },
      {
        $group: {
          _id: '$products',
          wishlistCount: { $sum: 1 },
        },
      },
      { $sort: { wishlistCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      {
        $project: {
          _id: 0,
          productId: '$_id',
          name: '$product.name',
          price: '$product.price',
          imageCover: '$product.imageCover',
          wishlistCount: 1,
        },
      },
    ]);

    return res.status(200).json({
      message: 'Top wishlisted products fetched successfully',
      count: topWishlisted.length,
      data: topWishlisted,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboardStats,
  getAllCarts,
  getAllWishlists,
  getWishlistStats,
};
