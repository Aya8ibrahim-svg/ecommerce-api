const SubCategory = require('../models/Subcategory');

const createSubCategory = async (req, res, next) => {
  try {
    const { name, category, description, image, isActive } = req.body;
    const newSubCategory = await SubCategory.create({name,category,description,image,isActive});
    return res.status(201).json({
      message: 'SubCategory is created Successfully',
      data: newSubCategory,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.statusCode || 400).json({
      error: error.message || error,
    });
  }
};

const getAllSubCategories = async (req, res, next) => {
  try {
    const allSubCategories = await SubCategory.find();
    return res.status(200).json({
      message: 'All SubCategory fetched successfully',
      count: allSubCategories.length,
      data: allSubCategories,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.statusCode || 500).json({
      error: error.message || error,
    });
  }
};

const getSubCategoriesByCategoryId = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    const subCategories = await SubCategory.find({ category: categoryId });

    return res.status(200).json({
      message: 'SubCategories fetched successfully',
      count: subCategories.length,
      data: subCategories,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.statusCode || 400).json({
      error: error.message || error,
    });
  }
};

const getSubCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subCategoryFound = await SubCategory.findById(id);

    if (!subCategoryFound) {
      return res.status(404).json({
        message: 'SubCategory is not found',
      });
    }

    return res.status(200).json({
      message: 'SubCategory is found',
      data: subCategoryFound,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.statusCode || 400).json({
      error: error.message || error,
    });
  }
};

const updateSubCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, category, description, image, isActive } = req.body;

    const subCategoryUpdate = await SubCategory.findByIdAndUpdate(
      id,
      { name, category, description, image, isActive },
      { new: true, runValidators: true }
    );

    if (!subCategoryUpdate) {
      return res.status(404).json({
        message: 'No subcategory update',
      });
    }

    return res.status(200).json({
      message: 'SubCategory is updated',
      data: subCategoryUpdate,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.statusCode || 400).json({
      error: error.message || error,
    });
  }
};

const deleteSubCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subCategoryDeleted = await SubCategory.deleteOneGuarded(id);

    return res.status(200).json({
      message: 'SubCategory is deleted',
      data: subCategoryDeleted,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.statusCode || 400).json({
      error: error.message || error,
    });
  }
};

module.exports = {
  createSubCategory,
  getAllSubCategories,
  getSubCategoriesByCategoryId,
  getSubCategoryById,
  updateSubCategory,
  deleteSubCategory,
};














