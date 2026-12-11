const Product = require("../models/Product");
const Review = require("../models/Review");
const { searchProducts } = require("../services/productSearch.service");
const { uploadProductImages } = require("../utils/productImages");

const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      subcategory,
      stock,
      imageCover,
      images,
      priceAfterDiscount,
      brand,
    } = req.body;
    const productData = {
      name,
      description,
      price,
      category,
      subcategory,
      stock,
      imageCover,
      images,
      priceAfterDiscount,
      brand,
    };

    if (
      req.files &&
      (req.files.imageCover?.length || req.files.images?.length)
    ) {
      const uploaded = await uploadProductImages(req.files);
      if (uploaded.imageCover) {
        productData.imageCover =
          uploaded.imageCover.url || uploaded.imageCover.secure_url;
      }
      if (uploaded.images.length) {
        productData.images = uploaded.images.map(
          (img) => img.url || img.secure_url,
        );
      }

    }

    const newProduct = await Product.create(productData);
    return res.status(201).json({
      message: "Product is created Successfully",
      data: newProduct,
    });
  } catch (error) {
    console.log(error);
    return res.status(400).json({ error: error.message || error });
  }
};

const getAllProducts = async (req, res, next) => {
  try {
    const { products, pagination } = await searchProducts(req.query);
    return res.status(200).json({
      message: "All products fetched successfully",
      count: products.length,
      pagination,
      data: products,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: error.message || error });
  }
};


const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const productFound = await Product.findById(id);

    if (!productFound) {
      return res.status(404).json({
        message: "Product is not found",
      });
    }
    return res.status(200).json({
      message: "Product is found",
      data: productFound,
    });
  } catch (error) {
    console.log(error);
    return res.status(400).json({ error: error.message || error });
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      price,
      category,
      subcategory,
      stock,
      imageCover,
      images,
      priceAfterDiscount,
      brand,
    } = req.body;
    const updateData = {
      name,
      description,
      price,
      category,
      subcategory,
      stock,
      imageCover,
      images,
      priceAfterDiscount,
      brand,
    };

<<<<<<< HEAD

    const updateProduct = async (req, res, next) => {
      try {
        const { id } = req.params;
        const { name, description, price, category, subcategory, stock, imageCover, images, priceAfterDiscount, brand } = req.body;
        const updateData = { name, description, price, category, subcategory, stock, imageCover, images, priceAfterDiscount, brand };

        if (req.files && (req.files.imageCover?.length || req.files.images?.length)) {
          const uploaded = await uploadProductImages(req.files);
          if (uploaded.imageCover) {
            updateData.imageCover = uploaded.imageCover.url || uploaded.imageCover.secure_url;
          }
          if (uploaded.images.length) {
            updateData.images = uploaded.images.map((img) => img.url || img.secure_url);
          }
        }

        Object.keys(updateData).forEach((key) => updateData[key] === undefined && delete updateData[key]);

        const productUpdate = await Product.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
        if (!productUpdate) {
          return res.status(404).json({
            message: "No Product update"
          })
        }
        return res.status(200).json({
          message: "Product is updated",
          data: productUpdate
        });
      }
      catch (error) {
        console.log(error);
        return res.status(400).json({ error: error.message || error });
      }
    }

    feat / testing - endpoint - modification
=======
 feat/testing-endpoint-modification
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
    if (
      req.files &&
      (req.files.imageCover?.length || req.files.images?.length)
    ) {
      const uploaded = await uploadProductImages(req.files);
      if (uploaded.imageCover) {
        updateData.imageCover =
          uploaded.imageCover.url || uploaded.imageCover.secure_url;
      }
      if (uploaded.images.length) {
        updateData.images = uploaded.images.map(
          (img) => img.url || img.secure_url,
        );
      }
    }

    Object.keys(updateData).forEach(
      (key) => updateData[key] === undefined && delete updateData[key],
    );

    const productUpdate = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!productUpdate) {
      return res.status(404).json({
        message: "No Product update",
      });
    }
    return res.status(200).json({
      message: "Product is updated",
      data: productUpdate,
    });
  } catch (error) {
    console.log(error);
    return res.status(400).json({ error: error.message || error });
  }
};

 dev

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const productDeleted = await Product.findByIdAndDelete(id);
    if (!productDeleted) {
      return res.status(404).json({
        message: "No Product deleted",
      });
    }
    return res.status(200).json({
      message: "Product is deleted",
      data: productDeleted,
    });
  } catch (error) {
    console.log(error);
    return res.status(400).json({ error: error.message || error });
  }
};

const addProductReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const existingReview = await Review.findOne({ product: id, user: req.user._id });
    if (existingReview) {
      return res.status(400).json({ message: "You have already reviewed this product" });
    }

    const review = await Review.create({
      product: id,
      user: req.user._id,
      rating,
      comment,
    });

    return res.status(201).json({
      message: "Review added successfully",
      data: review,
    });
  } catch (error) {
    return res.status(400).json({ error: error.message || error });
  }
};

const getProductReviews = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reviews = await Review.find({ product: id })
      .populate("user", "username avatar")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Product reviews fetched successfully",
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    return res.status(400).json({ error: error.message || error });
  }
};

const deleteProductReview = async (req, res, next) => {
  try {
    const { id, rid } = req.params;
    const review = await Review.findOne({ _id: rid, product: id });

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    if (String(review.user) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to delete this review" });
    }

    await Review.findOneAndDelete({ _id: rid, product: id });

    return res.status(200).json({ message: "Review deleted successfully" });
  } catch (error) {
    return res.status(400).json({ error: error.message || error });
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  addProductReview,
  getProductReviews,
  deleteProductReview,
};
