const mongoose = require("mongoose");

const SHIPPING_FEE = 5000;               // 50 EGP
const FREE_SHIPPING_THRESHOLD = 100000;  // 1000 EGP
const TAX_RATE = 0.14;

const integerMoney = {
  type: Number,
  min: 0,
  validate: {
    validator: Number.isInteger, message: "{PATH} must be an integer (piasters)",
  }
};

const orderItemSchema = new mongoose.Schema(
  {
    product: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "Product",
        required: true
    },
    name: { 
        type: String, 
        required: true 
    },
    image: { 
        type: String 
    },
    price: { 
        ...integerMoney,
        required: true
    },
    quantity: { 
        type: Number, 
        required: true, 
        min: 1,
        validate: { validator: Number.isInteger, message: "{PATH} must be a whole number" }
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    // Who placed the order
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // What was bought
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => arr.length > 0,
        message: "Order must have at least one item",
      },
    },

    // Where it ships
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      country: { type: String, required: true },
      city: { type: String, required: true },
      address: { type: String, required: true },
      postalCode: { type: String },
    },

    // Payment
    paymentMethod: {
      type: String,
      enum: ["cash", "stripe", "paypal", "paymob"],
      default: "cash",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    transactionId: { type: String }, // Stripe PaymentIntent ID

    // Money
    subtotal: { ...integerMoney },
    shippingFee: { ...integerMoney, default: 0 },
    tax: { ...integerMoney, default: 0 },
    discount: { ...integerMoney, default: 0 },
    totalPrice: { ...integerMoney, required: true },

    // Lifecycle
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "pending",
    },
    paidAt: { type: Date },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },

    // Notes
    customerNote: { type: String, maxlength: 1000 },
    adminNote: { type: String, maxlength: 1000 },
  },
  { timestamps: true }
);

orderSchema.pre("validate", function () {
  if (this.items && this.items.length > 0) {
    // subtotal
    const subtotal = this.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    //fees, tax, total
    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    const tax = Math.round(subtotal * TAX_RATE);
    const discount = Math.min(this.discount || 0, subtotal);

    this.subtotal = subtotal;
    this.shippingFee = shippingFee;
    this.tax = tax;
    this.discount = discount;
    this.totalPrice = subtotal + shippingFee + tax - discount;
  }

});

module.exports = mongoose.model("Order", orderSchema);
