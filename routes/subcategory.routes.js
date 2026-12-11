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

router.post('/', validateCreateSubCategory,createSubCategory);
router.get('/',getAllSubCategories);
router.get('/category/:categoryId', getSubCategoriesByCategoryId);
router.get('/:id',getSubCategoryById);
router.patch('/:id', validateUpdateSubCategory,updateSubCategory);
router.delete('/:id',deleteSubCategory);

module.exports = router;