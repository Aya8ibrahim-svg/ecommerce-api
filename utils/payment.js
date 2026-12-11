const stripe = require("../config/stripe");
const Order = require("../models/Order");
const AppError = require("./appError");

const createPaymentIntent = async (orderId, userId) => {
  // 1. Find order
  const order = await Order.findOne({
    _id: orderId,
    user: userId,
  });

  if (!order) {
    throw new AppError("Order not found", 404, "fail");
  }

  // 2. Validate payment method
  if (order.paymentMethod !== "stripe") {
    throw new AppError("Invalid payment method", 400, "fail");
  }

  // 3. Prevent duplicate payment
  if (order.paymentStatus === "paid") {
    throw new AppError("Order already paid", 400, "fail");
  }

  // 4. Reuse existing PaymentIntent
  if (order.transactionId) {
    const existingIntent = await stripe.paymentIntents.retrieve(
      order.transactionId,
    );

    if (existingIntent.status !== "canceled") {
      return {
        clientSecret: existingIntent.client_secret,
        paymentIntentId: existingIntent.id,
      };
    }
  }

  // 5. Calculate amount from database
  const amount = order.totalPrice;

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new AppError("Invalid order amount", 400, "fail");
  }

  // 6. Create PaymentIntent
  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency: "egp",

    automatic_payment_methods: {
      enabled: true,
      allow_redirects: "never",
    },

    metadata: {
      orderId: String(order._id),
      userId: String(userId),
    },
  });

  // 7. Save PaymentIntent ID
  order.transactionId = paymentIntent.id;

  await order.save();

  return {
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
  };
};

module.exports = {
  createPaymentIntent,
};
