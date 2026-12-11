const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  addProductReview,
  getProductReviews,
  deleteProductReview,
} = require("../controllers/productController");
const {
  validateCreateProduct,
  validateUpdateProduct,
} = require("../validation/product.validation");
const {
  validateProductSearchQuery,
} = require("../validation/productSearch.validation");
const uploadProductImages = require("../middleware/upload");
const express = require("express");

const mapUploadedFilesToBody = (req, res, next) => {
  if (req.files?.imageCover?.length && !req.body.imageCover) {
    req.body.imageCover = "https://res.cloudinary.com/placeholder/image.jpg";
  }
  return next();
};
const { protect } = require("../middleware/auth");
const adminOnly = require("../middleware/adminOnly");
const router = express.Router();

router.post(
  "/",
  protect,
  adminOnly,
  uploadProductImages,
  mapUploadedFilesToBody,
  validateCreateProduct,
  createProduct,
);
router.get("/", validateProductSearchQuery, getAllProducts);
router.get("/:id", getProductById);
router.put(
  "/:id",
  protect,
  adminOnly,
  uploadProductImages,
  mapUploadedFilesToBody,
  validateUpdateProduct,
  updateProduct,
);
router.delete("/:id", protect, adminOnly, deleteProduct);

router.post("/:id/reviews", protect, addProductReview);
router.get("/:id/reviews", getProductReviews);
router.delete("/:id/reviews/:rid", protect, deleteProductReview);

module.exports = router;
