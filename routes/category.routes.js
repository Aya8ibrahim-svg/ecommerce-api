const express = require('express');
const router = express.Router();

const {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
} = require('../controllers/category.controller');

const {
   validateCreateCategory,
   validateUpdateCategory,
} = require('../validation/category.validation')


const { protect } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

router.post('/', protect, adminOnly, validateCreateCategory, createCategory);
router.get('/', getAllCategories);
router.get('/:id', getCategoryById);
router.patch('/:id', protect, adminOnly, validateUpdateCategory, updateCategory);
router.delete('/:id', protect, adminOnly, deleteCategory);

module.exports = router;
