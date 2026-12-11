const stripe = require("../config/stripe");
const Order = require("../models/Order");

const stripeWebhook = async (req, res) => {
  const signature = req.headers["stripe-signature"];

  let event;

  // 1. Verify Stripe signature
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    console.error("Webhook signature error:", error.message);

    return res.status(400).send("Invalid signature");
  }

  try {
    const paymentIntent = event.data.object;

    const orderId = paymentIntent.metadata?.orderId;

    if (!orderId) {
      return res.status(200).json({
        received: true,
      });
    }

    // 2. Find related order
    const order = await Order.findOne({
      _id: orderId,
      transactionId: paymentIntent.id,
      paymentMethod: "stripe",
    });

    if (!order) {
      console.error("Order not found for PaymentIntent");

      return res.status(200).json({
        received: true,
      });
    }

    // 3. Handle successful payment
    if (event.type === "payment_intent.succeeded") {
      const expectedAmount = order.totalPrice;
      if (
        paymentIntent.amount_received !== expectedAmount ||
        paymentIntent.currency !== "egp"
      ) {
        console.error("Payment amount mismatch");

        return res.status(200).json({
          received: true,
        });
      }

      await Order.findOneAndUpdate(
        {
          _id: order._id,
          transactionId: paymentIntent.id,
          paymentStatus: {
            $nin: ["paid", "refunded"],
          },
        },
        {
          $set: {
            paymentStatus: "paid",
            paidAt: new Date(),
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        },
      );
    }

    // 4. Handle failed payment
    if (event.type === "payment_intent.payment_failed") {
      await Order.findOneAndUpdate(
        {
          _id: order._id,
          transactionId: paymentIntent.id,
          paymentStatus: {
            $nin: ["paid", "refunded"],
          },
        },
        {
          $set: {
            paymentStatus: "failed",
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        },
      );
    }

    return res.status(200).json({
      received: true,
    });
  } catch (error) {
    console.error("Webhook processing error:", error);

    return res.status(500).json({
      message: "Webhook processing failed",
    });
  }
};

module.exports = stripeWebhook;
