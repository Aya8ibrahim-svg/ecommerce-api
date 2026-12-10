const mongoose = require("mongoose");
const Order = require("../../models/Order");
const TEST_DB_URI =
  process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/ecommerce_test";
const getValidationError = async (doc) => {
  try {
    await doc.validate();
  } catch (err) {
    return err;
  }
  return null;
};
const validOrderData = () => ({
  user: new mongoose.Types.ObjectId(),
  items: [
    {
      product: new mongoose.Types.ObjectId(),
      name: "Keyboard",
      price: 10000,
      quantity: 2,
    },
  ],
  shippingAddress: {
    fullName: "Yara Khattab",
    phone: "01012345678",
    country: "Egypt",
    city: "Cairo",
    address: "Nasr City",
  },
});
beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI);
}, 60000);
afterEach(async () => {
  await Order.deleteMany({});
});
afterAll(async () => {
  await Order.collection.drop().catch(() => {});
  await mongoose.disconnect();
});
describe("Order model", () => {
  describe("validation", () => {
    test("accepts valid data", async () => {
      const order = new Order(validOrderData());
      expect(await getValidationError(order)).toBeNull();
    });
    test("rejects missing required fields", async () => {
      const data = validOrderData();
      delete data.user;
      delete data.shippingAddress.phone;
      const err = await getValidationError(new Order(data));
      expect(err.errors.user).toBeDefined();
      expect(err.errors["shippingAddress.phone"]).toBeDefined();
    });
    test("rejects an empty items array", async () => {
      const data = validOrderData();
      data.items = [];
      const err = await getValidationError(new Order(data));
      expect(err.errors.items).toBeDefined();
    });
    test("rejects invalid item price and quantity", async () => {
      const data = validOrderData();
      data.items[0].price = -100;
      data.items[0].quantity = 0;
      const err = await getValidationError(new Order(data));
      expect(err.errors["items.0.price"]).toBeDefined();
      expect(err.errors["items.0.quantity"]).toBeDefined();
    });
    test("rejects invalid payment method and order status", async () => {
      const data = validOrderData();
      data.paymentMethod = "bitcoin";
      data.status = "unknown";
      const err = await getValidationError(new Order(data));
      expect(err.errors.paymentMethod).toBeDefined();
      expect(err.errors.status).toBeDefined();
    });
    test("rejects customer note longer than 1000 characters", async () => {
      const data = validOrderData();
      data.customerNote = "A".repeat(1001);
      const err = await getValidationError(new Order(data));
      expect(err.errors.customerNote).toBeDefined();
    });
  });
  describe("defaults", () => {
    test("uses default payment and order statuses", () => {
      const order = new Order(validOrderData());
      expect(order.paymentMethod).toBe("cash");
      expect(order.paymentStatus).toBe("pending");
      expect(order.status).toBe("pending");
      expect(order.discount).toBe(0);
    });
  });
  describe("price calculations", () => {
    test("calculates subtotal, shipping, tax and total correctly", async () => {
      const order = new Order(validOrderData());
      await order.validate();
      expect(order.subtotal).toBe(20000);
      expect(order.shippingFee).toBe(5000);
      expect(order.tax).toBe(2800);
      expect(order.totalPrice).toBe(27800);
    });
    test("offers free shipping at the threshold", async () => {
      const data = validOrderData();
      data.items[0].price = 50000;
      data.items[0].quantity = 2;
      const order = new Order(data);
      await order.validate();
      expect(order.subtotal).toBe(100000);
      expect(order.shippingFee).toBe(0);
    });
    test("applies discount without exceeding subtotal", async () => {
      const data = validOrderData();
      data.discount = 50000;
      const order = new Order(data);
      await order.validate();
      expect(order.discount).toBe(20000);
      expect(order.totalPrice).toBe(7800);
    });
    test("calculates subtotal for multiple items", async () => {
      const data = validOrderData();
      data.items.push({
        product: new mongoose.Types.ObjectId(),
        name: "Mouse",
        price: 5000,
        quantity: 1,
      });
      const order = new Order(data);
      await order.validate();
      expect(order.subtotal).toBe(25000);
      expect(order.totalPrice).toBe(33500);
    });
  });
  describe("database", () => {
    test("saves order with timestamps and calculated prices", async () => {
      const order = await Order.create(validOrderData());
      expect(order.createdAt).toBeInstanceOf(Date);
      expect(order.updatedAt).toBeInstanceOf(Date);
      expect(order.subtotal).toBe(20000);
      expect(order.totalPrice).toBe(27800);
    });
  });
});
