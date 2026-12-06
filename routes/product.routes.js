const express = require('express');
const router = express.Router();

const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');

const {
  validateCreateProduct,
  validateUpdateProduct,
} = require('../validation/product.validation');
const {
  validateProductSearchQuery,
} = require('../validation/productSearch.validation');

router.post('/', validateCreateProduct, createProduct);
router.get('/', validateProductSearchQuery, getAllProducts);
router.get('/:id', getProductById);
router.put('/:id', validateUpdateProduct, updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;








