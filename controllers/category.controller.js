const Category = require('../models/Category');

const createCategory = async (req, res, next) => {
  try {
    const { image, description, name, isActive } = req.body;
    const newCategory = await Category.create({image,description,name,isActive,});

    return res.status(201).json({
      message: 'Category is created Successfully',
      data: newCategory,
    });
  } catch (error) {
    console.log(error);
    return res.status(400).json({ error: error.message || error });
  }
};

const getAllCategories = async (req, res, next) => {
  try {
    const allCategories = await Category.find();

    return res.status(200).json({
      message: 'All Category fetched successfully',
      count: allCategories.length,
      data: allCategories,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: error.message || error });
  }
};

const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const categoryFound = await Category.findById(id);

    if (!categoryFound) {
      return res.status(404).json({
        message: 'category is not found',
      });
    }

    return res.status(200).json({
      message: 'category is found',
      data: categoryFound,
    });
  } catch (error) {
    console.log(error);
    return res.status(400).json({ error: error.message || error });
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { image, description, name, isActive } = req.body;

    const categoryUpdate = await Category.findByIdAndUpdate(
      id,
      { image, description, name, isActive },
      { new: true, runValidators: true }
    );

    if (!categoryUpdate) {
      return res.status(404).json({
        message: 'No category update',
      });
    }

    return res.status(200).json({
      message: 'category is updated',
      data: categoryUpdate,
    });
  } catch (error) {
    console.log(error);
    return res.status(400).json({ error: error.message || error });
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const categoryDeleted = await Category.deleteOneGuarded(id);

    return res.status(200).json({
      message: 'category is deleted',
      data: categoryDeleted,
    });
  } catch (error) {
    console.log(error);
    return res.status(error.statusCode || 400).json({
      error: error.message || error,
    });
  }
};

module.exports = {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
};