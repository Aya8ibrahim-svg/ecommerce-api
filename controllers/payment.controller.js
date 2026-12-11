const payment = require("../utils/payment");
const createPaymentIntent = async (req, res, next) => {
  try {
    const result = await payment.createPaymentIntent(
      req.params.orderId,
      req.user._id,
    );

    res.status(200).json({
      status: "success",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentIntent,
};
