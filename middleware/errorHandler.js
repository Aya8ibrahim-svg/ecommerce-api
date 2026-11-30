const errorHandler=(err,req,res,next)=>{

const statusCode = err.name === "ValidationError" ? 400 : err.statusCode || 500  
  const isDevelopment=process.env.NODE_ENV ==="development"
    console.error(err)
    res.status(statusCode ||500).json({
        status:err.statusText || "error",
        message:!isDevelopment && statusCode===500?
        "Internal Server Error":
        err.message || "Internal Server Error",
        ...(isDevelopment ? {stack:err.stack}: {} )

    })
}

module.exports=errorHandler


