const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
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
const router = express.Router();

router.post(
  "/",
  uploadProductImages,
  mapUploadedFilesToBody,
  validateCreateProduct,
  createProduct,
);
router.get("/", validateProductSearchQuery, getAllProducts);
router.get("/:id", getProductById);
router.put(
  "/:id",
  uploadProductImages,
  mapUploadedFilesToBody,
  validateUpdateProduct,
  updateProduct,
);
router.delete("/:id", deleteProduct);

module.exports = router;
