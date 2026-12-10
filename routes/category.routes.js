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


router.post('/', validateCreateCategory, createCategory);
router.get('/', getAllCategories);
router.get('/:id', getCategoryById);
router.patch('/:id', validateUpdateCategory, updateCategory);
router.delete('/:id', deleteCategory);

module.exports = router;
