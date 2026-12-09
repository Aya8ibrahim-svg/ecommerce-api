const mongoose = require('mongoose');
const CartModel = require('../models/Cart');
const ProductModel = require('../models/Product');
const OrderModel = require('../models/Order');
const AppError = require('../utils/AppError');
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

const createOrder = asyncWrapper(async (req, res) => {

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
                const product = await ProductModel.findOneAndUpdate(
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
            const [created] = await OrderModel.create(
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

module.exports = { createOrder };