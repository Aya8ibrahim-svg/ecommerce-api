const mongoose = require("mongoose");
const os = require("node:os");
const Cart = require("../../models/Cart");

const TEST_DB_URI =
  process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/ecommerce_test";
const newId = () => new mongoose.Types.ObjectId();
const makeItem = (overrides = {}) => ({
  product: newId(),
  name: "Phone",
  quantity: 2,
  price: 100,
  image: "phone.jpg",
  ...overrides,
});
const makeCart = (overrides = {}) =>
  new Cart({ user: newId(), items: [makeItem()], ...overrides });
const getValidationError = async (doc) => {
  try {
    await doc.validate();
  } catch (err) {
    return err;
  }
  return null;
};
beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI, { runtimeAdapters: { os } });
  await Cart.init();
}, 60000);
afterEach(async () => {
  await Cart.deleteMany({});
});
afterAll(async () => {
  await Cart.collection.drop().catch(() => {});
  await mongoose.disconnect();
});
describe("Cart model", () => {
  describe("cart validation", () => {
    test("accepts a valid cart", async () => {
      expect(await getValidationError(makeCart())).toBeNull();
    });
    test("rejects missing user", async () => {
      const err = await getValidationError(new Cart({ items: [makeItem()] }));
      expect(err.errors.user.kind).toBe("required");
    });
    test("rejects invalid user ObjectId", async () => {
      const err = await getValidationError(makeCart({ user: "invalid-id" }));
      expect(err.errors.user.name).toBe("CastError");
    });
    test("accepts empty items", async () => {
      expect(await getValidationError(makeCart({ items: [] }))).toBeNull();
    });
    test("items defaults to an empty array", () => {
      const cart = new Cart({ user: newId() });
      expect(cart.items).toHaveLength(0);
    });
  });
  describe("item validation", () => {
    test("rejects missing product", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ product: undefined })] }),
      );
      expect(err.errors["items.0.product"].kind).toBe("required");
    });
    test("rejects missing name", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ name: undefined })] }),
      );
      expect(err.errors["items.0.name"].kind).toBe("required");
    });
    test("rejects missing quantity", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ quantity: undefined })] }),
      );
      expect(err.errors["items.0.quantity"].kind).toBe("required");
    });
    test("rejects quantity less than 1", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ quantity: 0 })] }),
      );
      expect(err.errors["items.0.quantity"].kind).toBe("min");
    });
    test("accepts quantity of exactly 1", async () => {
      expect(
        await getValidationError(
          makeCart({ items: [makeItem({ quantity: 1 })] }),
        ),
      ).toBeNull();
    });
    test("rejects non-integer quantity", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ quantity: 1.5 })] }),
      );
      expect(err.errors["items.0.quantity"].message).toBe(
        "Quantity must be an integer",
      );
    });
    test("rejects missing price", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ price: undefined })] }),
      );
      expect(err.errors["items.0.price"].kind).toBe("required");
    });
    test("rejects negative price", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ price: -10 })] }),
      );
      expect(err.errors["items.0.price"].message).toBe(
        "Price cannot be negative",
      );
    });
    test("accepts price of 0", async () => {
      expect(
        await getValidationError(makeCart({ items: [makeItem({ price: 0 })] })),
      ).toBeNull();
    });
    test("rejects non-finite price (Infinity)", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ price: Infinity })] }),
      );
      expect(err.errors["items.0.price"].message).toBe(
        "Price must be a finite number",
      );
    });
    test("rejects missing image", async () => {
      const err = await getValidationError(
        makeCart({ items: [makeItem({ image: undefined })] }),
      );
      expect(err.errors["items.0.image"].kind).toBe("required");
    });
    test("trims name and image", async () => {
      const cart = makeCart({
        items: [makeItem({ name: "  Phone  ", image: "  phone.jpg  " })],
      });
      expect(cart.items[0].name).toBe("Phone");
      expect(cart.items[0].image).toBe("phone.jpg");
    });
  });
  describe("coupon validation", () => {
    test("uppercases and trims coupon code", () => {
      const cart = makeCart({
        coupon: {
          code: " save10 ",
          discountType: "percentage",
          discountValue: 10,
        },
      });
      expect(cart.coupon.code).toBe("SAVE10");
    });
    test.each(["percentage", "fixed"])(
      "accepts discountType '%s'",
      async (discountType) => {
        const cart = makeCart({
          coupon: { code: "TEST", discountType, discountValue: 10 },
        });
        expect(await getValidationError(cart)).toBeNull();
      },
    );
    test("rejects invalid discountType", async () => {
      const cart = makeCart({
        coupon: { code: "TEST", discountType: "invalid", discountValue: 10 },
      });
      const err = await getValidationError(cart);
      expect(err.errors["coupon.discountType"].kind).toBe("enum");
    });
    test("rejects negative discountValue", async () => {
      const cart = makeCart({
        coupon: { code: "TEST", discountType: "fixed", discountValue: -10 },
      });
      const err = await getValidationError(cart);
      expect(err.errors["coupon.discountValue"].message).toBe(
        "Discount value cannot be negative",
      );
    });
  });
  describe("virtuals", () => {
    test("subtotal = sum of price x quantity", () => {
      const cart = makeCart({
        items: [
          makeItem({ quantity: 2, price: 100 }),
          makeItem({ name: "Mouse", quantity: 3, price: 50 }),
        ],
      });
      expect(cart.subtotal).toBe(350);
    });
    test("subtotal is 0 for an empty cart", () => {
      expect(makeCart({ items: [] }).subtotal).toBe(0);
    });
    test("itemCount = total units across all items", () => {
      const cart = makeCart({
        items: [
          makeItem({ quantity: 2 }),
          makeItem({ name: "Mouse", quantity: 3, price: 50 }),
        ],
      });
      expect(cart.itemCount).toBe(5);
    });
    test("itemCount is 0 for an empty cart", () => {
      expect(makeCart({ items: [] }).itemCount).toBe(0);
    });
    test("no coupon: discountAmount is 0 and total equals subtotal", () => {
      const cart = makeCart();
      expect(cart.discountAmount).toBe(0);
      expect(cart.total).toBe(200);
    });
    test("percentage discount", () => {
      const cart = makeCart({
        coupon: {
          code: "SAVE10",
          discountType: "percentage",
          discountValue: 10,
        },
      });
      expect(cart.subtotal).toBe(200);
      expect(cart.discountAmount).toBe(20);
      expect(cart.total).toBe(180);
    });
    test("percentage above 100% is capped at subtotal (total never negative)", () => {
      const cart = makeCart({
        coupon: { code: "BIG", discountType: "percentage", discountValue: 150 },
      });
      expect(cart.discountAmount).toBe(200);
      expect(cart.total).toBe(0);
    });
    test("fixed discount", () => {
      const cart = makeCart({
        coupon: { code: "OFF50", discountType: "fixed", discountValue: 50 },
      });
      expect(cart.discountAmount).toBe(50);
      expect(cart.total).toBe(150);
    });
    test("fixed discount cannot exceed subtotal", () => {
      const cart = makeCart({
        coupon: { code: "TEST", discountType: "fixed", discountValue: 500 },
      });
      expect(cart.discountAmount).toBe(200);
      expect(cart.total).toBe(0);
    });
    test("discount on an empty cart is 0", () => {
      const cart = makeCart({
        items: [],
        coupon: { code: "OFF50", discountType: "fixed", discountValue: 50 },
      });
      expect(cart.discountAmount).toBe(0);
      expect(cart.total).toBe(0);
    });
    test("negative discountValue never increases the total", () => {
      const cart = makeCart({
        coupon: { code: "BAD", discountType: "fixed", discountValue: -50 },
      });
      expect(cart.discountAmount).toBe(0);
      expect(cart.total).toBe(200);
    });
    test("incomplete coupon (code only) gives no discount", () => {
      const cart = makeCart({ coupon: { code: "TEST" } });
      expect(cart.discountAmount).toBe(0);
      expect(cart.total).toBe(200);
    });
    test("coupon without discountValue gives no discount", () => {
      const cart = makeCart({
        coupon: { code: "TEST", discountType: "percentage" },
      });
      expect(cart.discountAmount).toBe(0);
    });
    test("decimal prices are calculated accurately", () => {
      const cart = makeCart({
        items: [makeItem({ price: 19.99, quantity: 3 })],
        coupon: {
          code: "SAVE10",
          discountType: "percentage",
          discountValue: 10,
        },
      });
      expect(cart.subtotal).toBeCloseTo(59.97, 2);
      expect(cart.discountAmount).toBe(6);
      expect(cart.total).toBe(53.97);
    });
    test("virtuals are included in toJSON and toObject", () => {
      const cart = makeCart();
      expect(cart.toJSON()).toMatchObject({
        subtotal: 200,
        discountAmount: 0,
        total: 200,
        itemCount: 2,
      });
      expect(cart.toObject()).toMatchObject({ subtotal: 200, total: 200 });
    });
    test("virtuals are not stored in the database", async () => {
      const saved = await makeCart().save();
      const raw = await Cart.collection.findOne({ _id: saved._id });
      expect(raw.subtotal).toBeUndefined();
      expect(raw.total).toBeUndefined();
      expect(raw.itemCount).toBeUndefined();
    });
  });
  describe("database", () => {
    test("saves a cart and reads the items back", async () => {
      const saved = await makeCart().save();
      const found = await Cart.findById(saved._id);
      expect(found.items).toHaveLength(1);
      expect(found.items[0].name).toBe("Phone");
      expect(found.subtotal).toBe(200);
    });
    test("rejects a second cart for the same user (E11000)", async () => {
      const userId = newId();
      await makeCart({ user: userId }).save();
      await expect(makeCart({ user: userId }).save()).rejects.toMatchObject({
        code: 11000,
      });
    });
    test("allows different users to each have a cart", async () => {
      await makeCart().save();
      await expect(makeCart().save()).resolves.toBeDefined();
    });
  });
});

describe("virtuals update automatically", () => {
  test("adding an item updates subtotal, itemCount and total", () => {
    const cart = makeCart();
    expect(cart.subtotal).toBe(200);
    expect(cart.itemCount).toBe(2);
    cart.items.push(makeItem({ name: "Mouse", price: 50, quantity: 3 }));
    expect(cart.subtotal).toBe(350);
    expect(cart.itemCount).toBe(5);
    expect(cart.total).toBe(350);
  });

  test("changing a quantity updates subtotal and total", () => {
    const cart = makeCart();
    cart.items[0].quantity = 5;
    expect(cart.subtotal).toBe(500);
    expect(cart.itemCount).toBe(5);
    expect(cart.total).toBe(500);
  });

  test("removing an item updates subtotal and itemCount", () => {
    const cart = makeCart({
      items: [makeItem(), makeItem({ name: "Mouse", price: 50, quantity: 3 })],
    });
    expect(cart.subtotal).toBe(350);
    cart.items.splice(1, 1);
    expect(cart.subtotal).toBe(200);
    expect(cart.itemCount).toBe(2);
    expect(cart.total).toBe(200);
  });

  test("applying a coupon after creation updates discount and total", () => {
    const cart = makeCart();
    expect(cart.total).toBe(200);
    cart.coupon = {
      code: "SAVE10",
      discountType: "percentage",
      discountValue: 10,
    };
    expect(cart.discountAmount).toBe(20);
    expect(cart.total).toBe(180);
  });

  test("removing the coupon brings the total back to the subtotal", () => {
    const cart = makeCart({
      coupon: { code: "SAVE10", discountType: "percentage", discountValue: 10 },
    });
    expect(cart.total).toBe(180);
    cart.coupon = undefined;
    expect(cart.discountAmount).toBe(0);
    expect(cart.total).toBe(200);
  });

  test("switching the coupon recalculates the discount", () => {
    const cart = makeCart({
      coupon: { code: "SAVE10", discountType: "percentage", discountValue: 10 },
    });
    expect(cart.discountAmount).toBe(20);
    cart.coupon = { code: "OFF50", discountType: "fixed", discountValue: 50 };
    expect(cart.discountAmount).toBe(50);
    expect(cart.total).toBe(150);
  });

  test("emptying the cart zeroes everything even with a coupon", () => {
    const cart = makeCart({
      coupon: { code: "OFF50", discountType: "fixed", discountValue: 50 },
    });
    cart.items = [];
    expect(cart.subtotal).toBe(0);
    expect(cart.itemCount).toBe(0);
    expect(cart.discountAmount).toBe(0);
    expect(cart.total).toBe(0);
  });

  test("virtuals reflect changes after save and re-read", async () => {
    const saved = await makeCart().save();
    saved.items.push(makeItem({ name: "Mouse", price: 50, quantity: 3 }));
    saved.coupon = {
      code: "SAVE10",
      discountType: "percentage",
      discountValue: 10,
    };
    await saved.save();
    const found = await Cart.findById(saved._id);
    expect(found.subtotal).toBe(350);
    expect(found.discountAmount).toBe(35);
    expect(found.total).toBe(315);
  });
});
