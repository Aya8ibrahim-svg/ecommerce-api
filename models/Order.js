const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    product: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "Product" 
    },
    name: { 
        type: String, 
        required: true 
    },
    image: { 
        type: String 
    },
    price: { 
        type: Number, 
        required: true, 
        min: 0 
    },
    quantity: { 
        type: Number, 
        required: true, 
        min: 1 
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
    subtotal: { type: Number, min: 0 },
    shippingFee: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    discount: { type: Number, default: 0, min: 0 },
    totalPrice: { type: Number, required: true },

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

orderSchema.pre("validate", function (next) {
  if (this.items && this.items.length > 0) {
    // subtotal
    const subtotal = this.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    //fees, tax, total
    const shippingFee = subtotal >= 1000 ? 0 : 50;
    const tax = subtotal * 0.14;
    const discount = this.discount || 0;
    const total = subtotal + shippingFee + tax - discount;

    this.subtotal = Number(subtotal.toFixed(2));
    this.shippingFee = shippingFee;
    this.tax = Number(tax.toFixed(2));
    this.totalPrice = Number(Math.max(total, 0).toFixed(2));
  }

});

module.exports = mongoose.model("Order", orderSchema);