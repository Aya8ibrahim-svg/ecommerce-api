const mongoose = require('mongoose');
const CartModel = require('../models/Cart');
const Order = require("../models/Order");
const Product = require("../models/Product");
<<<<<<< HEAD
const AppError = require('../utils/appError');
=======
const AppError = require('../utils/AppError');
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
const asyncWrapper = require('../utils/asyncwrapper');
const { toPiasters } = require('../utils/mony');

const effectivePrice = (product) => product.priceAfterDiscount ?? product.price;

// discount in piasters
const calcDiscount = (coupon, subtotalPiasters) => {
    if (!coupon || !coupon.discountType || coupon.discountValue == null) return 0;

    const discount =
        coupon.discountType === 'percentage'
            ? Math.round(subtotalPiasters * (coupon.discountValue / 100))
            : toPiasters(coupon.discountValue);

    return Math.min(Math.max(discount, 0), subtotalPiasters);
};

exports.createOrder = asyncWrapper(async (req, res) => {

    const { shippingAddress, paymentMethod, customerNote } = req.body;

    const session = await mongoose.startSession();
    let order;

    try {
        await session.withTransaction(async () => {
            order = null; 

            //user's cart
            const cart = await CartModel.findOne({ user: req.user._id }).session(session);
            if (!cart || cart.items.length === 0) {
                throw new AppError('Your cart is empty.', 400, 'fail');
            }

            //stock of every product
            const orderItems = [];
            for (const item of cart.items) {
                const product = await Product.findOneAndUpdate(
                    {
                        _id: item.product,
                        isActive: true,
                        stock: { $gte: item.quantity },
                    },
                    { $inc: { stock: -item.quantity, sold: item.quantity } },
                    { new: true, session, _allowAccountingUpdate: true }
                );

                if (!product) {
                    throw new AppError(
                        `"${item.name}" is unavailable or does not have enough stock.`,
                        400,
                        'fail'
                    );
                }

                //snapshot for the order items
                orderItems.push({
                    product: product._id,
                    name: product.name,
                    image: product.imageCover || product.images?.[0],
                    price: toPiasters(effectivePrice(product)),
                    quantity: item.quantity,
                });
            }

            //discount
            const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
            const discount = calcDiscount(cart.coupon, subtotal);

            //create the order
            const [created] = await Order.create(
                [
                    {
                        user: req.user._id,
                        items: orderItems,
                        shippingAddress,
                        paymentMethod,
                        customerNote,
                        discount,
                    },
                ],
                { session }
            );
            order = created;

            //empty the cart
            cart.items = [];
            cart.coupon = undefined;
            await cart.save({ session });
        });
    } finally {
        await session.endSession();
    }

    return res.status(201).json({
        status: 201,
        message: 'Order created successfully.',
        data: order,
    });
});

//////////////////////
const CANCELLABLE_STATUSES = ["pending", "confirmed"];
const ALLOWED_STATUSES = [
  "pending","confirmed", "processing", "shipped","delivered","cancelled","returned",
];
const getUserId = (user) => String(user?._id || user?.id || "");
////////////////////////
const sendError = (res, message, statusCode = 400) =>
  res.status(statusCode).json({
    success: false,
    message,
  });

////////////////////supports pagination & status filter
exports.getMyOrders = asyncWrapper(async (req, res) => {
  const userId = getUserId(req.user);

  if (!userId) {
    return sendError(res, "Unauthorized.", 401);
  }

  const filter = { user: userId };

  if (req.query.status) {
    if (!ALLOWED_STATUSES.includes(req.query.status)) {
      return sendError(res, "Invalid order status filter.", 400);
    }
    filter.status = req.query.status;
  }

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("items.product", "name imageCover images price"),
    Order.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalOrders / limit) || 1;

  return res.status(200).json({
    success: true,
    count: orders.length,totalOrders,page,totalPages,orders,
  });
});

//////////////////////////////////////////////////////owner only
exports.getOrderById = asyncWrapper(async (req, res) => {
  const userId = getUserId(req.user);

  if (!userId) {
    return sendError(res, "Unauthorized.", 401);
  }

  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return sendError(res, "Invalid order ID.", 400);
  }

  const order = await Order.findById(id).populate(
    "items.product","name imageCover images price"
  );

  if (!order) {
    return sendError(res, "Order not found.", 404);
  }

  if (String(order.user) !== userId) {
    return sendError(res, "Not authorized to view this order.", 403);
  }

  return res.status(200).json({
    success: true,
    order,
  });
});

////////////////// status is pending or confirmed; restores stock
exports.cancelOrder = asyncWrapper(async (req, res) => {
  const userId = getUserId(req.user);

  if (!userId) {
    return sendError(res, "Unauthorized.", 401);
  }

  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return sendError(res, "Invalid order ID.", 400);
  }

  const session = await mongoose.startSession();
  let updatedOrder;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(id).session(session);

      if (!order) {
        const err = new Error("Order not found.");
        err.statusCode = 404;
        throw err;
      }

      if (String(order.user) !== userId) {
        const err = new Error("Not authorized to cancel this order.");
        err.statusCode = 403;
        throw err;
      }

      if (order.status === "cancelled") {
        const err = new Error("Order is already cancelled.");
        err.statusCode = 400;
        throw err;
      }

      if (!CANCELLABLE_STATUSES.includes(order.status)) {
        const err = new Error(
          `Cannot cancel order when status is "${order.status}".`
        );
        err.statusCode = 400;
        throw err;
      }

      /////////
      for (const item of order.items) {
      const restored = await Product.findOneAndUpdate(
     { _id: item.product, sold: { $gte: item.quantity } },
     {
      $inc: {
        stock: item.quantity,
        sold: -item.quantity,
      },
     },
     {
      session,
      runValidators: true,
      _allowAccountingUpdate: true,
     }
     );

     if (!restored) {
     await Product.findByIdAndUpdate(
      item.product,
      { $inc: { stock: item.quantity } },
      {
        session,
        runValidators: true,
      }
     );
     }
     }
     ///////////////////////////////
      order.status = "cancelled";
      order.cancelledAt = new Date();
      updatedOrder = await order.save({ session });
     });
     } catch (err) {
     if (err.statusCode) {
      return sendError(res, err.message, err.statusCode);
     }
     throw err;
     } finally {
     await session.endSession();
    }

  return res.status(200).json({
    success: true,
    message: "Order cancelled successfully.",
    order: updatedOrder,
  });
});
