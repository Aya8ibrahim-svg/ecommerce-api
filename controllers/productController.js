const Product = require('../models/Product')
const { searchProducts } = require('../services/productSearch.service')

const createProduct = async (req,res,next)=>{
    try{
       const {name,description,price,category,subcategory,stock,imageCover,priceAfterDiscount,brand} = req.body
       const newProduct = await Product.create({name,description,price,category,subcategory,stock,imageCover,priceAfterDiscount,brand})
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
        const { products, pagination } = await searchProducts(req.query);
        return res.status(200).json({
            message: "All products fetched successfully",
            count: products.length,
            pagination,
            data: products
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
       const {name,description,price,category,subcategory,stock,imageCover,priceAfterDiscount,brand} = req.body;
       const productUpdate = await Product.findByIdAndUpdate(id,{name,description,price,category,subcategory,stock,imageCover,priceAfterDiscount,brand},{new:true ,runValidators:true}) 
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



module.exports ={
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct
}


