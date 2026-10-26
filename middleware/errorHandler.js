const errorHandler=(err,req,res,next)=>{
    res.status(err.statusCode ||500).json({
        status:err.statusText || "Error",
        message:err.message || "Internal Server Error",data:null
    })
}

module.exports=errorHandler
