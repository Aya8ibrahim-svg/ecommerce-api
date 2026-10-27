const Wishlist = require("../models/Wishlist")


const addToWishlist = async(req ,res) =>{
    try{
        const {userId , productId} =req.body;
        const product = await product.findById(productId);
        if(!product){
            return res.status(404).json({
                success:false,
                message:"product is not exist"
            })
        } 
        const wishlist = await Wishlist.findOneAndUpdate(
            {user:userId},
            {$addToSet: {products: productId}},
            {new: true, upsert:true , runValidators:true}
        );
        return res.status(200).json({
            success:true,
            message:"we add product sucess",
            data:wishlist
        }) ;
    }catch(error){
        return res.status(500).json({
            success:false,
            message:error.message
        });   
    }
} 


module.exports = {
  addToWishlist
};





