const express = require('express');
const router = express.Router();

const {
  createSubCategory,
  getAllSubCategories,
  getSubCategoriesByCategoryId,
  getSubCategoryById,
  updateSubCategory,
  deleteSubCategory,
} = require('../controllers/subcategory.controller');

const {
  validateCreateSubCategory,
  validateUpdateSubCategory,
} = require('../validation/subcategory.validation');

const { protect } = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');

router.post('/', protect, adminOnly, validateCreateSubCategory, createSubCategory);
router.get('/', getAllSubCategories);
router.get('/category/:categoryId', getSubCategoriesByCategoryId);
router.get('/:id', getSubCategoryById);
router.patch('/:id', protect, adminOnly, validateUpdateSubCategory, updateSubCategory);
router.delete('/:id', protect, adminOnly, deleteSubCategory);

module.exports = router;