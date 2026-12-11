
jest.mock("../../models/Product", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
}));

const Product = require("../../models/Product");

const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} = require("../../controllers/productController");

describe("Product Controller", () => {
  let req;
  let res;
  let next;

  let consoleLogSpy;

  const mockProduct = {
    _id: "product123",
    name: "Laptop",
    description: "Gaming Laptop",
    price: 20000,
    category: "electronics",
    stock: 10,
    imageCover: "laptop.webp",
    priceAfterDiscount: 18000,
    brand: "HP",
  };

  // =========================
  // Setup
  // =========================

  beforeEach(() => {
    jest.clearAllMocks();

    req = {
      body: {},
      params: {},
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    next = jest.fn();

    // Prevent console output during tests
    consoleLogSpy = jest
      .spyOn(console, "log")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
  });

  // =========================
  // createProduct
  // =========================

  describe("createProduct", () => {
    test("should create a product successfully", async () => {
      req.body = { ...mockProduct };

      Product.create.mockResolvedValue(mockProduct);

      await createProduct(req, res, next);

      expect(Product.create).toHaveBeenCalledTimes(1);

      expect(Product.create).toHaveBeenCalledWith({
        name: mockProduct.name,
        description: mockProduct.description,
        price: mockProduct.price,
        category: mockProduct.category,
        stock: mockProduct.stock,
        imageCover: mockProduct.imageCover,
        priceAfterDiscount: mockProduct.priceAfterDiscount,
        brand: mockProduct.brand,
      });

      expect(res.status).toHaveBeenCalledWith(201);

      expect(res.json).toHaveBeenCalledWith({
        message: "Product is created Successfully",
        data: mockProduct,
      });
    });

    test("should handle product creation errors", async () => {
      const error = new Error("Database creation failed");

      req.body = { ...mockProduct };

      Product.create.mockRejectedValue(error);

      await createProduct(req, res, next);

      expect(Product.create).toHaveBeenCalledTimes(1);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        error: "Database creation failed",
      });

      expect(consoleLogSpy).toHaveBeenCalledWith(error);
    });

    test("should handle errors without a message", async () => {
      const error = "Unknown error";

      Product.create.mockRejectedValue(error);

      await createProduct(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        error: "Unknown error",
      });
    });
  });

  // =========================
  // getAllProducts
  // =========================

  describe("getAllProducts", () => {
    test("should return all products successfully", async () => {
      const products = [
        mockProduct,
        {
          ...mockProduct,
          _id: "product456",
          name: "Keyboard",
        },
      ];

      Product.find.mockResolvedValue(products);

      await getAllProducts(req, res, next);

      expect(Product.find).toHaveBeenCalledTimes(1);
      expect(Product.find).toHaveBeenCalledWith();

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "All products fetched successfully",
        count: 2,
        data: products,
      });
    });

    test("should return empty array when no products exist", async () => {
      Product.find.mockResolvedValue([]);

      await getAllProducts(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "All products fetched successfully",
        count: 0,
        data: [],
      });
    });

    test("should handle database errors", async () => {
      const error = new Error("Database fetch failed");

      Product.find.mockRejectedValue(error);

      await getAllProducts(req, res, next);

      expect(res.status).toHaveBeenCalledWith(500);

      expect(res.json).toHaveBeenCalledWith({
        error: "Database fetch failed",
      });

      expect(consoleLogSpy).toHaveBeenCalledWith(error);
    });
  });

  // =========================
  // getProductById
  // =========================

  describe("getProductById", () => {
    test("should return product by ID successfully", async () => {
      req.params.id = "product123";

      Product.findById.mockResolvedValue(mockProduct);

      await getProductById(req, res, next);

      expect(Product.findById).toHaveBeenCalledTimes(1);

      expect(Product.findById).toHaveBeenCalledWith("product123");

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Product is found",
        data: mockProduct,
      });
    });

    test("should return 404 when product is not found", async () => {
      req.params.id = "unknown123";

      Product.findById.mockResolvedValue(null);

      await getProductById(req, res, next);

      expect(Product.findById).toHaveBeenCalledWith("unknown123");

      expect(res.status).toHaveBeenCalledWith(404);

      expect(res.json).toHaveBeenCalledWith({
        message: "Product is not found",
      });
    });

    test("should handle database errors", async () => {
      const error = new Error("Invalid product ID");

      req.params.id = "invalid-id";

      Product.findById.mockRejectedValue(error);

      await getProductById(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        error: "Invalid product ID",
      });

      expect(consoleLogSpy).toHaveBeenCalledWith(error);
    });
  });

  // =========================
  // updateProduct
  // =========================

  describe("updateProduct", () => {
    test("should update product successfully", async () => {
      req.params.id = "product123";
      req.body = { ...mockProduct, name: "Updated Laptop" };

      const updatedProduct = {
        ...mockProduct,
        name: "Updated Laptop",
      };

      Product.findByIdAndUpdate.mockResolvedValue(updatedProduct);

      await updateProduct(req, res, next);

      expect(Product.findByIdAndUpdate).toHaveBeenCalledTimes(1);

      expect(Product.findByIdAndUpdate).toHaveBeenCalledWith(
        "product123",
        {
          name: "Updated Laptop",
          description: mockProduct.description,
          price: mockProduct.price,
          category: mockProduct.category,
          stock: mockProduct.stock,
          imageCover: mockProduct.imageCover,
          priceAfterDiscount: mockProduct.priceAfterDiscount,
          brand: mockProduct.brand,
        },
        {
          new: true,
          runValidators: true,
        }
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Product is updated",
        data: updatedProduct,
      });
    });

    test("should return 404 when product does not exist", async () => {
      req.params.id = "unknown123";
      req.body = { name: "Updated Laptop" };

      Product.findByIdAndUpdate.mockResolvedValue(null);

      await updateProduct(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);

      expect(res.json).toHaveBeenCalledWith({
        message: "No Product update",
      });
    });

    test("should handle validation errors", async () => {
      const error = new Error("Product validation failed");

      req.params.id = "product123";
      req.body = { price: -100 };

      Product.findByIdAndUpdate.mockRejectedValue(error);

      await updateProduct(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        error: "Product validation failed",
      });

      expect(consoleLogSpy).toHaveBeenCalledWith(error);
    });
  });

  // =========================
  // deleteProduct
  // =========================

  describe("deleteProduct", () => {
    test("should delete product successfully", async () => {
      req.params.id = "product123";

      Product.findByIdAndDelete.mockResolvedValue(mockProduct);

      await deleteProduct(req, res, next);

      expect(Product.findByIdAndDelete).toHaveBeenCalledTimes(1);

      expect(Product.findByIdAndDelete).toHaveBeenCalledWith(
        "product123"
      );

      expect(res.status).toHaveBeenCalledWith(200);

      expect(res.json).toHaveBeenCalledWith({
        message: "Product is deleted",
        data: mockProduct,
      });
    });

    test("should return 404 when product does not exist", async () => {
      req.params.id = "unknown123";

      Product.findByIdAndDelete.mockResolvedValue(null);

      await deleteProduct(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);

      expect(res.json).toHaveBeenCalledWith({
        message: "No Product deleted",
      });
    });

    test("should handle database errors", async () => {
      const error = new Error("Database deletion failed");

      req.params.id = "product123";

      Product.findByIdAndDelete.mockRejectedValue(error);

      await deleteProduct(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);

      expect(res.json).toHaveBeenCalledWith({
        error: "Database deletion failed",
      });

      expect(consoleLogSpy).toHaveBeenCalledWith(error);
    });
  });
});
