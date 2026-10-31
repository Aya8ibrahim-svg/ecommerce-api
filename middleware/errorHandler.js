const errorHandler=(err,req,res,next)=>{
   
    const isProduction=process.env.NODE_ENV ==="production"
    console.error(err)
    res.status(err.statusCode ||500).json({
        status:err.statusText || "error",
        message:isProduction && err.statusCode===500?
        "Internal Server Error":
        err.message || "Internal Server Error",
        ...(isProduction ? {} :
            {stack:err.stack}
        )

    })
}

module.exports=errorHandler


