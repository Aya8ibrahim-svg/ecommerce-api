
/**
 * Payment system tests
 * Stack: Jest
 *
 * Place this file at: tests/payment.test.js
 *
 * Tests:
 * - PaymentIntent service
 * - Payment controller
 * - Stripe webhook
 */

jest.mock("../config/stripe", () => ({
  paymentIntents: {
    create: jest.fn(),
    retrieve: jest.fn(),
  },
  webhooks: {
    constructEvent: jest.fn(),
  },
}));

jest.mock("../models/Order", () => ({
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));

const stripe = require("../config/stripe");
const Order = require("../models/Order");

const paymentService = require("../utils/payment");
const paymentController = require("../controllers/payment.controller");
const stripeWebhook = require("../controllers/webhook.controller");

// ========================
// Helpers
// ========================

const makeOrder = (overrides = {}) => ({
  _id: "order-123",
  user: "user-123",
  paymentMethod: "stripe",
  paymentStatus: "pending",
  totalPrice: 200000, // 2000 EGP in piastres
  transactionId: undefined,
  save: jest.fn().mockResolvedValue(true),
  ...overrides,
});

const makeResponse = () => {
  const res = {};

  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);

  return res;
};

describe("Payment system", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ========================
  // Payment Service
  // ========================

  describe("payment service - createPaymentIntent", () => {
    test("creates a PaymentIntent successfully", async () => {
      const order = makeOrder();

      Order.findOne.mockResolvedValue(order);

      stripe.paymentIntents.create.mockResolvedValue({
        id: "pi_test_123",
        client_secret: "pi_test_123_secret_test",
      });

      const result = await paymentService.createPaymentIntent(
        "order-123",
        "user-123",
      );

      expect(Order.findOne).toHaveBeenCalledWith({
        _id: "order-123",
        user: "user-123",
      });

      // totalPrice is already stored in piastres.
      // It must NOT be multiplied by 100 again.
      expect(stripe.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 200000,
          currency: "egp",
          automatic_payment_methods: {
            enabled: true,
            allow_redirects: "never",
          },
          metadata: {
            orderId: "order-123",
            userId: "user-123",
          },
        }),
      );

      expect(order.transactionId).toBe("pi_test_123");
      expect(order.save).toHaveBeenCalledTimes(1);

      expect(result).toEqual({
        clientSecret: "pi_test_123_secret_test",
        paymentIntentId: "pi_test_123",
      });
    });

    test("throws 404 when order does not exist", async () => {
      Order.findOne.mockResolvedValue(null);

      await expect(
        paymentService.createPaymentIntent(
          "missing-order",
          "user-123",
        ),
      ).rejects.toThrow("Order not found");

      expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
    });

    test("rejects non-Stripe payment methods", async () => {
      Order.findOne.mockResolvedValue(
        makeOrder({ paymentMethod: "cash" }),
      );

      await expect(
        paymentService.createPaymentIntent(
          "order-123",
          "user-123",
        ),
      ).rejects.toThrow("Invalid payment method");

      expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
    });

    test("rejects an already paid order", async () => {
      Order.findOne.mockResolvedValue(
        makeOrder({ paymentStatus: "paid" }),
      );

      await expect(
        paymentService.createPaymentIntent(
          "order-123",
          "user-123",
        ),
      ).rejects.toThrow("Order already paid");

      expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
    });

    test("reuses an existing non-canceled PaymentIntent", async () => {
      const order = makeOrder({
        transactionId: "pi_existing_123",
      });

      Order.findOne.mockResolvedValue(order);

      stripe.paymentIntents.retrieve.mockResolvedValue({
        id: "pi_existing_123",
        status: "requires_payment_method",
        client_secret: "existing_client_secret",
      });

      const result = await paymentService.createPaymentIntent(
        "order-123",
        "user-123",
      );

      expect(stripe.paymentIntents.retrieve).toHaveBeenCalledWith(
        "pi_existing_123",
      );

      expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
      expect(order.save).not.toHaveBeenCalled();

      expect(result).toEqual({
        clientSecret: "existing_client_secret",
        paymentIntentId: "pi_existing_123",
      });
    });

    test("creates a new PaymentIntent if previous one was canceled", async () => {
      const order = makeOrder({
        transactionId: "pi_canceled_123",
      });

      Order.findOne.mockResolvedValue(order);

      stripe.paymentIntents.retrieve.mockResolvedValue({
        id: "pi_canceled_123",
        status: "canceled",
        client_secret: null,
      });

      stripe.paymentIntents.create.mockResolvedValue({
        id: "pi_new_123",
        client_secret: "new_client_secret",
      });

      const result = await paymentService.createPaymentIntent(
        "order-123",
        "user-123",
      );

      expect(stripe.paymentIntents.create).toHaveBeenCalledTimes(1);
      expect(order.transactionId).toBe("pi_new_123");
      expect(order.save).toHaveBeenCalledTimes(1);

      expect(result.paymentIntentId).toBe("pi_new_123");
    });

    test("rejects invalid or zero amounts", async () => {
      Order.findOne.mockResolvedValue(
        makeOrder({ totalPrice: 0 }),
      );

      await expect(
        paymentService.createPaymentIntent(
          "order-123",
          "user-123",
        ),
      ).rejects.toThrow("Invalid order amount");

      expect(stripe.paymentIntents.create).not.toHaveBeenCalled();
    });

    test("propagates Stripe API errors", async () => {
      Order.findOne.mockResolvedValue(makeOrder());

      stripe.paymentIntents.create.mockRejectedValue(
        new Error("Stripe API unavailable"),
      );

      await expect(
        paymentService.createPaymentIntent(
          "order-123",
          "user-123",
        ),
      ).rejects.toThrow("Stripe API unavailable");
    });
  });

  // ========================
  // Payment Controller
  // ========================

  describe("payment controller", () => {
    test("returns PaymentIntent result successfully", async () => {
      const result = {
        clientSecret: "client_secret_test",
        paymentIntentId: "pi_test_123",
      };

      const serviceSpy = jest
        .spyOn(paymentService, "createPaymentIntent")
        .mockResolvedValue(result);

      const req = {
        params: { orderId: "order-123" },
        user: { _id: "user-123" },
      };

      const res = makeResponse();
      const next = jest.fn();

      await paymentController.createPaymentIntent(
        req,
        res,
        next,
      );

      expect(serviceSpy).toHaveBeenCalledWith(
        "order-123",
        "user-123",
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        status: "success",
        data: result,
      });

      expect(next).not.toHaveBeenCalled();

      serviceSpy.mockRestore();
    });

    test("passes errors to Express error handler", async () => {
      const error = new Error("Order not found");

      const serviceSpy = jest
        .spyOn(paymentService, "createPaymentIntent")
        .mockRejectedValue(error);

      const req = {
        params: { orderId: "missing-order" },
        user: { _id: "user-123" },
      };

      const res = makeResponse();
      const next = jest.fn();

      await paymentController.createPaymentIntent(
        req,
        res,
        next,
      );

      expect(next).toHaveBeenCalledWith(error);
      expect(res.status).not.toHaveBeenCalled();

      serviceSpy.mockRestore();
    });
  });

  // ========================
  // Stripe Webhook
  // ========================

  describe("Stripe webhook", () => {
    const validSignature = "stripe-signature-test";

    const makeEvent = ({
      type = "payment_intent.succeeded",
      amountReceived = 200000,
      currency = "egp",
      metadata = {
        orderId: "order-123",
        userId: "user-123",
      },
    } = {}) => ({
      id: "evt_test_123",
      type,
      data: {
        object: {
          id: "pi_test_123",
          amount_received: amountReceived,
          currency,
          metadata,
        },
      },
    });

    test("rejects invalid Stripe signature", async () => {
      stripe.webhooks.constructEvent.mockImplementation(() => {
        throw new Error("Invalid signature");
      });

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from(
          '{"type":"payment_intent.succeeded"}',
        ),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.send).toHaveBeenCalledWith("Invalid signature");

      expect(Order.findOne).not.toHaveBeenCalled();
    });

    test("marks order as paid after successful payment", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent(),
      );

      Order.findOne.mockResolvedValue(makeOrder());

      Order.findOneAndUpdate.mockResolvedValue(
        makeOrder({ paymentStatus: "paid" }),
      );

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(stripe.webhooks.constructEvent).toHaveBeenCalledWith(
        req.body,
        validSignature,
        process.env.STRIPE_WEBHOOK_SECRET,
      );

      expect(Order.findOne).toHaveBeenCalledWith({
        _id: "order-123",
        transactionId: "pi_test_123",
        paymentMethod: "stripe",
      });

      // 200000 piastres, NOT 20000000.
      expect(Order.findOneAndUpdate).toHaveBeenCalledWith(
        {
          _id: "order-123",
          transactionId: "pi_test_123",
          paymentStatus: {
            $nin: ["paid", "refunded"],
          },
        },
        {
          $set: {
            paymentStatus: "paid",
            paidAt: expect.any(Date),
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        },
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        received: true,
      });
    });

    test("does not mark order as paid when amount is incorrect", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent({ amountReceived: 100000 }),
      );

      Order.findOne.mockResolvedValue(makeOrder());

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(Order.findOneAndUpdate).not.toHaveBeenCalled();

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        received: true,
      });
    });

    test("does not mark order as paid when currency is incorrect", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent({ currency: "usd" }),
      );

      Order.findOne.mockResolvedValue(makeOrder());

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(Order.findOneAndUpdate).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test("acknowledges event without orderId metadata", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent({ metadata: {} }),
      );

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(Order.findOne).not.toHaveBeenCalled();

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        received: true,
      });
    });

    test("acknowledges event when related order is not found", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent(),
      );

      Order.findOne.mockResolvedValue(null);

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(Order.findOneAndUpdate).not.toHaveBeenCalled();

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        received: true,
      });
    });

    test("handles payment_intent.payment_failed", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent({
          type: "payment_intent.payment_failed",
        }),
      );

      Order.findOne.mockResolvedValue(makeOrder());

      Order.findOneAndUpdate.mockResolvedValue(
        makeOrder({ paymentStatus: "failed" }),
      );

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(Order.findOneAndUpdate).toHaveBeenCalledWith(
        {
          _id: "order-123",
          transactionId: "pi_test_123",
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

      expect(res.status).toHaveBeenCalledWith(200);
    });

    test("does not downgrade an already paid order", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent({
          type: "payment_intent.payment_failed",
        }),
      );

      Order.findOne.mockResolvedValue(
        makeOrder({ paymentStatus: "paid" }),
      );

      Order.findOneAndUpdate.mockResolvedValue(null);

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(Order.findOneAndUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          paymentStatus: {
            $nin: ["paid", "refunded"],
          },
        }),
        expect.any(Object),
        expect.any(Object),
      );

      expect(res.status).toHaveBeenCalledWith(200);
    });

    test("returns 500 when database processing fails", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent(),
      );

      Order.findOne.mockRejectedValue(
        new Error("Database unavailable"),
      );

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(500);

      expect(res.json).toHaveBeenCalledWith({
        message: "Webhook processing failed",
      });
    });

    test("ignores unrelated event types", async () => {
      stripe.webhooks.constructEvent.mockReturnValue(
        makeEvent({
          type: "payment_intent.processing",
        }),
      );

      Order.findOne.mockResolvedValue(makeOrder());

      const req = {
        headers: {
          "stripe-signature": validSignature,
        },
        body: Buffer.from("raw-stripe-body"),
      };

      const res = makeResponse();

      await stripeWebhook(req, res);

      expect(Order.findOneAndUpdate).not.toHaveBeenCalled();

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        received: true,
      });
    });
  });
});
