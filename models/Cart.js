
const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            uppercase: true,
            trim: true
        },

        discountType: {
            type: String,
            enum: ["percentage", "fixed"]
        },

        discountValue: {
            type: Number,
            min: [0, "Discount value cannot be negative"],

            validate: [
                {
                    validator: Number.isFinite,
                    message: "Discount value must be a finite number"
                },
                {
                    validator: function (value) {
                        return this.discountType !== "percentage" || value <= 100;
                    },
                    message: "Percentage discount cannot exceed 100%"
                }
            ]
        }
    },
    { _id: false }
);


const cartSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "User",
        unique: true
    },

    items: {
        type: [{
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
                required: true
            },
            name: {
                type: String,
                required: true,
                trim: true
            },
            quantity: {
                type: Number,
                required: true,
                min: [1, "Quantity must be at least 1"],
                validate: {
                    validator: Number.isInteger,
                    message: "Quantity must be an integer"
                }
            },
            price: {
                type: Number,
                required: true,
                min: [0, "Price cannot be negative"],
                validate: {
                    validator: Number.isFinite,
                    message: "Price must be a finite number"
                }
            },
            image: {
                type: String,
                required: true,
                trim: true
            }
        }],
        validate: {
            validator: function (items) {
                const productIds = items.map(item =>
                    item.product?.toString()
                );

                return new Set(productIds).size === productIds.length;
            },
            message: "Duplicate products are not allowed in the cart"
        }
    },
    coupon: {
        type: couponSchema,
        default: undefined
    }




}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});



function roundMoney(amount) {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
}




cartSchema.virtual("subtotal").get(function () {
    let subtotal = this.items.reduce((acc, current) => {
        let itemTotal = current.price * current.quantity

        let total = acc + itemTotal

        return total

    }, 0)


    return roundMoney(subtotal);
})

cartSchema.virtual("discountAmount").get(function () {

    if (!this.coupon || !this.coupon.discountType || this.coupon.discountValue == null) {
        return 0;
    }


    const discountValue = this.coupon.discountValue;
    const subtotal = this.subtotal
    let discountAmount;
    if (this.coupon.discountType === "percentage") {

        discountAmount = ((discountValue / 100) * subtotal)


    } else if (this.coupon.discountType === "fixed") {
        discountAmount = discountValue;
    }

    discountAmount = Math.min(Math.max(discountAmount, 0), subtotal);

    return roundMoney(discountAmount);

})


cartSchema.virtual("total").get(function () {
    const discount = this.discountAmount;
    const subtotal = this.subtotal

    let total = subtotal - discount;



    return roundMoney(total);

})


cartSchema.virtual("itemCount").get(function () {
    const count = this.items.reduce((acc, current) => acc + current.quantity, 0);
    return count
});



const Cart = mongoose.model("Cart", cartSchema)

module.exports = Cart;