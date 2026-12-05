const express = require('express');
const router = express.Router();

const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts,
} = require('../controllers/productController');

const {
  validateCreateProduct,
  validateUpdateProduct,
} = require('../validation/product.validation');

const { validateSearchQuery } = require('../validation/productSearch.validation');

router.post('/', validateCreateProduct, createProduct);
router.get('/', getAllProducts);
// IMPORTANT: must be declared BEFORE '/:id', otherwise Express treats the
// word "search" as a product id.
router.get('/search', validateSearchQuery, searchProducts);
router.get('/:id', getProductById);
router.put('/:id', validateUpdateProduct, updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
