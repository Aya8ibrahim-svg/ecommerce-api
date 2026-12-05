const Product = require('../models/Product')
const asyncWrapper = require('../utils/asyncwrapper')
const productSearchService = require('../services/productSearch.service')

const createProduct = async (req,res,next)=>{
    try{
       const {name,description,price,category,subcategory,stock,imageCover,images,priceAfterDiscount,brand,tags} = req.body
       const newProduct = await Product.create({name,description,price,category,subcategory,stock,imageCover,images,priceAfterDiscount,brand,tags})
       return res.status(201).json({
         message:"Product is created Successfully",
         data:newProduct  
       })
    }
    catch(error){
       console.log(error)
       return res.status(400).json({error:error.message || error})
    }
}

const getAllProducts = async (req, res, next) => {
    try {
        const allProducts = await Product.find();
        return res.status(200).json({
            message: "All products fetched successfully",
            count: allProducts.length,
            data: allProducts
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ error: error.message || error });
    }
}

const getProductById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const productFound = await Product.findById(id);

        if (!productFound) {
            return res.status(404).json({
                message: "Product is not found"
            });
        }         
        return res.status(200).json({
                message: "Product is found",
                data: productFound
        });

    } catch (error) {
        console.log(error);
        return res.status(400).json({ error: error.message || error });
    }
}

const updateProduct = async(req,res,next)=>{
    try{
       const {id} = req.params;
       const {name,description,price,category,subcategory,stock,imageCover,images,priceAfterDiscount,brand,tags} = req.body;
       const productUpdate = await Product.findByIdAndUpdate(id,{name,description,price,category,subcategory,stock,imageCover,images,priceAfterDiscount,brand,tags},{new:true ,runValidators:true}) 
       if(!productUpdate){
         return res.status(404).json({
            message:"No Product update"
         })  
       } 
       return res.status(200).json({
            message: "Product is updated",
            data: productUpdate            
        });
    }
    catch(error) {
        console.log(error);
        return res.status(400).json({ error: error.message || error });
    }  
}

const deleteProduct = async (req,res,next) =>{
    try{
        const {id} =req.params;
        const productDeleted = await Product.findByIdAndDelete(id) 
        if(!productDeleted){
           return res.status(404).json({
            message:"No Product deleted"
         })  
        }
        return res.status(200).json({
            message: "Product is deleted",
            data:productDeleted            
        });
    }
    catch(error) {
        console.log(error);
        return res.status(400).json({ error: error.message || error });
    }  
}



// GET /api/products/search
// Query: q, category, subcategory, brand, tags, tagsMatch, minPrice, maxPrice,
//        sort, page, limit   (validated by validateSearchQuery)
const searchProducts = asyncWrapper(async (req, res) => {
    const { items, pagination } = await productSearchService.searchProducts(
        req.searchParams
    );

    return res.status(200).json({
        status: 'success',
        message: 'Products fetched successfully',
        count: items.length,
        pagination,
        data: items
    });
});

module.exports ={
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    searchProducts
}


