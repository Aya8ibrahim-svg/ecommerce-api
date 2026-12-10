const Order=require("../models/Order")
const AppError=require("../utils/AppError")
const mongoose=require("mongoose")
const Product=require("../models/Product")
const User=require("../models/User")
const ORDER_STATUS=["pending","confirmed","processing","shipped","delivered","cancelled","returned"]
const PAYMENT_STATUS=["pending","paid","failed","refunded"]
const PAYMENT_METHODS=["cash","stripe","paypal","paymob"]
const SORT_FIELDS=["createdAt","totalPrice","status","paymentStatus"]
const ALLOWED_STATUS_TRANSITIONS = {
pending:["confirmed","cancelled"],
confirmed:["processing","cancelled"],
processing:["shipped"],
shipped:["delivered"],
delivered:["returned"],
cancelled:[],
returned:[]
}
const { sendOrderStatusEmail } = require("../utils/orderEmails")

const getAllOrders=async(req,res,next)=>{
    try{
        const {status,paymentStatus,paymentMethod,from,to,sort}=req.query
        const filter={}
        //filter status
        if(status!==undefined){
            if(typeof status !=="string" || !ORDER_STATUS.includes(status.toLowerCase())){
                throw new AppError("Invalid order status filter",400,"fail")
            }
            filter.status=status.toLowerCase()
        }
        //filter paymentstatus
        if(paymentStatus!==undefined){
            if(typeof paymentStatus !=="string" || !PAYMENT_STATUS.includes(paymentStatus.toLowerCase())){
                throw new AppError("Invalid payment status filter",400,"fail")
            }
            filter.paymentStatus=paymentStatus.toLowerCase()
        }
        //filter paymentmethods
        if(paymentMethod!==undefined){
            if(typeof paymentMethod !=="string" || !PAYMENT_METHODS.includes(paymentMethod.toLowerCase())){
                throw new AppError("Invalid payment method filter",400,"fail")
            }
            filter.paymentMethod=paymentMethod.toLowerCase()
        }

        const createdAt={}
        let startDate,endDate
        if(from!==undefined){
            if(typeof from !== "string"){
                throw new AppError("Invalid start date",400,"fail")
            }
            startDate=new Date(from)
            if(Number.isNaN(startDate.getTime())){
            throw new AppError("Invalid start date",400,"fail")
        }
        startDate.setHours(0,0,0,0)
        createdAt.$gte=startDate
        }
        if(to!==undefined){
            if(typeof to !== "string"){
                throw new AppError("Invalid end date",400,"fail")
            }
            endDate=new Date(to)
            if(Number.isNaN(endDate.getTime())){
            throw new AppError("Invalid end date",400,"fail")
        }
        endDate.setHours(23, 59, 59, 999)
        createdAt.$lte=endDate
        }
        if(startDate && endDate && startDate>endDate){
            throw new AppError("start date cannot be after end date",400,"fail")
        }
        if(Object.keys(createdAt).length>0){
            filter.createdAt=createdAt
        }

        //sort
        const sortValue= typeof sort==="string" && sort.trim() ? sort.trim():"-createdAt"
        const sortField=sortValue.startsWith("-")?sortValue.slice(1):sortValue
        if(!SORT_FIELDS.includes(sortField)){
            throw new AppError("Invalid sort field",400,"fail")
        }
        const sortOptions={
            [sortField]:sortValue.startsWith("-")?-1:1
        }

        const reqPage=Number.parseInt(req.query.page,10)
        const reqLimit=Number.parseInt(req.query.limit,10)
        const page=Number.isInteger(reqPage)&&reqPage>0?reqPage:1
        const limit=Number.isInteger(reqLimit)&&reqLimit>0?Math.min(reqLimit, 100):10
        const skip=(page-1)*limit

        const [orders,total]=await Promise.all([
            Order.find(filter).populate("user","username email phone").sort(sortOptions).skip(skip).limit(limit),
            Order.countDocuments(filter)
        ])
        return res.status(200).json({
            success:true,
            message:"Order fetched successfully",
            pagination:{
                total,page,limit,
                totalPages:Math.ceil(total/limit) || 0
            },
            data:orders
        })
    } catch(error){
            return next(error)
    }
}

const getOrderById=async(req,res,next)=>{
    try{
        const {id}=req.params
        if(!mongoose.Types.ObjectId.isValid(id)){
            throw new AppError("Invalid order ID",400,"fail")
        }
        const order=await Order.findById(id).populate("user","username email phone")
        if(!order){
            throw new AppError("Order not found",404,"fail")
        }
        return res.status(200).json({
            success:true,
            message:"Order details fetched successfully",
            data:order
        })

    }catch(error){
        return next(error)
    }
}

const restoreOrderStock=async(order,session)=>{
    for(const item of order.items){
        const restored=await Product.findOneAndUpdate(
            {_id:item.product,
            sold:{$gte:item.quantity}
            },{
            $inc:{stock:item.quantity,sold:-item.quantity}
            },
            {
            session,runValidators:true,_allowAccountingUpdate:true
            }
        )
        if (!restored) {
            const productExists=await Product.findById(item.product).session(session)
            if(!productExists){
                throw new AppError("Product not found while restoring stock",404,"fail")
            }
            throw new AppError("Cannot restore stock because sold quantity is insufficient",409,"fail")
        }
    }
}

const updateOrderStatus=async(req,res,next)=>{
    let session
    try{
        const {id}=req.params
        const {status,adminNote}=req.body || {}
        if(!mongoose.Types.ObjectId.isValid(id)){
            throw new AppError("Invalid order ID",400,"fail")
        }
        if(typeof status!=="string"||!status.trim()){
            throw new AppError("Order status is required",400,"fail")
        }
        const newStatus=status.trim().toLowerCase()
        if(!ORDER_STATUS.includes(newStatus)){
            throw new AppError("Invalid order status",400,"fail")
        }
        if(adminNote!==undefined){
            if(typeof adminNote!=="string"||adminNote.length>1000){
                throw new AppError("Invalid admin note",400,"fail")
            }
        }
        let order,prevStatus
        if(newStatus==="cancelled"){
            session=await mongoose.startSession()
            await session.withTransaction(async()=>{
                order=await Order.findById(id).session(session)
                 if(!order){
                    throw new AppError("Order not found",404,"fail")
                 }
                 if(!ALLOWED_STATUS_TRANSITIONS[order.status]?.includes(newStatus)){
                    throw new AppError(`Cannot change order status from ${order.status} to ${newStatus}`,400,"fail")
                 }
                 prevStatus=order.status
                 await restoreOrderStock(order,session)
                 order.status="cancelled"
                 order.cancelledAt=new Date()
                 if(adminNote!==undefined){
                    order.adminNote=adminNote
                  }
                  order=await order.save({session})
                })   
        }else{
             order=await Order.findById(id)
             if(!order){
             throw new AppError("Order not found",404,"fail")
             }
             if(!ALLOWED_STATUS_TRANSITIONS[order.status]?.includes(newStatus)){
                    throw new AppError(`Cannot change order status from ${order.status} to ${newStatus}`,400,"fail")
             }
             prevStatus=order.status
             if(adminNote!==undefined){
                 order.adminNote=adminNote
             }
             order.status=newStatus
             if(newStatus==="delivered"&&!order.deliveredAt){
                order.deliveredAt=new Date()
             }
             await order.save()

        }
        try {
        const user=await User.findById(order.user)
        if(user){
          await sendOrderStatusEmail(order,user,prevStatus)
        }
        } catch(emailError){
         console.error("Failed to send order status email:",emailError)
        }
        return res.status(200).json({
            success:true,
            message:"Order status updated successfully",
            data:{
                order,
                prevStatus,
                currentStatus:order.status
            }
        })
        
    }catch(error){
        return next(error)
    }finally{
        if(session){
            await session.endSession()
        }
    }
}

module.exports={
    getAllOrders,
    getOrderById,
    updateOrderStatus
}