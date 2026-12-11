const Order=require("../models/Order")
const AppError=require("../utils/appError")
const mongoose=require("mongoose")
const Product=require("../models/Product")
const User=require("../models/User")
const { sendOrderStatusEmail } = require("../utils/orderEmails")
const {validateObjectId,validateOrderQuery, validateStatusUpdate}=require("../validation/adminOrder.validation")
const ALLOWED_STATUS_TRANSITIONS = {
    pending:["confirmed","cancelled"],
    confirmed:["processing","cancelled"],
    processing:["shipped"],
    shipped:["delivered"],
    delivered:["returned"],
    cancelled:[],
    returned:[]
}

const getAllOrders=async(req,res,next)=>{
    try{
        const {filter,sortOptions,page,limit,skip}=validateOrderQuery(req.query)
        const [orders,total]=await Promise.all([
            Order.find(filter).populate("user","username email phone").sort(sortOptions).skip(skip).limit(limit),
            Order.countDocuments(filter)
        ])
        return res.status(200).json({
            success:true,
            message:"Orders fetched successfully",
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
        validateObjectId(id)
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
        validateObjectId(id)
        const {newStatus,adminNote}=validateStatusUpdate(req.body)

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