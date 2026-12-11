<<<<<<< HEAD
const mongoose = require("mongoose")
const AppError = require("../utils/appError")
const ORDER_STATUS = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"]
const PAYMENT_STATUS = ["pending", "paid", "failed", "refunded"]
const PAYMENT_METHODS = ["cash", "stripe", "paypal", "paymob"]
const SORT_FIELDS = ["createdAt", "totalPrice", "status", "paymentStatus"]

const validateObjectId = (id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new AppError("Invalid order ID", 400, "fail")
    }
}

const validateOrderQuery = (query) => {
    const { status, paymentStatus, paymentMethod, from, to, sort } = query
    const filter = {}
    //filter status
    if (status !== undefined) {
        if (typeof status !== "string" || !ORDER_STATUS.includes(status.toLowerCase())) {
            throw new AppError("Invalid order status filter", 400, "fail")
        }
        filter.status = status.toLowerCase()
    }
    //filter paymentstatus
    if (paymentStatus !== undefined) {
        if (typeof paymentStatus !== "string" || !PAYMENT_STATUS.includes(paymentStatus.toLowerCase())) {
            throw new AppError("Invalid payment status filter", 400, "fail")
        }
        filter.paymentStatus = paymentStatus.toLowerCase()
    }
    //filter paymentmethods
    if (paymentMethod !== undefined) {
        if (typeof paymentMethod !== "string" || !PAYMENT_METHODS.includes(paymentMethod.toLowerCase())) {
            throw new AppError("Invalid payment method filter", 400, "fail")
        }
        filter.paymentMethod = paymentMethod.toLowerCase()
    }
    const createdAt = {}
    let startDate, endDate
    if (from !== undefined) {
        if (typeof from !== "string") {
            throw new AppError("Invalid start date", 400, "fail")
        }
        startDate = new Date(from)
        if (Number.isNaN(startDate.getTime())) {
            throw new AppError("Invalid start date", 400, "fail")
        }
        startDate.setHours(0, 0, 0, 0)
        createdAt.$gte = startDate
    }
    if (to !== undefined) {
        if (typeof to !== "string") {
            throw new AppError("Invalid end date", 400, "fail")
        }
        endDate = new Date(to)
        if (Number.isNaN(endDate.getTime())) {
            throw new AppError("Invalid end date", 400, "fail")
        }
        endDate.setHours(23, 59, 59, 999)
        createdAt.$lte = endDate
    }
    if (startDate && endDate && startDate > endDate) {
        throw new AppError("start date cannot be after end date", 400, "fail")
    }
    if (Object.keys(createdAt).length > 0) {
        filter.createdAt = createdAt
    }
    const sortValue = typeof sort === "string" && sort.trim() ? sort.trim() : "-createdAt"
    const sortField = sortValue.startsWith("-") ? sortValue.slice(1) : sortValue
    if (!SORT_FIELDS.includes(sortField)) {
        throw new AppError("Invalid sort field", 400, "fail")
    }
    const sortOptions = { [sortField]: sortValue.startsWith("-") ? -1 : 1 }
    const reqPage = Number.parseInt(query.page, 10)
    const reqLimit = Number.parseInt(query.limit, 10)
    const page = Number.isInteger(reqPage) && reqPage > 0 ? reqPage : 1
    const limit = Number.isInteger(reqLimit) && reqLimit > 0 ? Math.min(reqLimit, 100) : 10
    const skip = (page - 1) * limit

    return { filter, sortOptions, page, limit, skip }
}

const validateStatusUpdate = (body) => {
    const { status, adminNote } = body || {}
    if (typeof status !== "string" || !status.trim()) {
        throw new AppError("Order status is required", 400, "fail")
    }
    const newStatus = status.trim().toLowerCase()
    if (!ORDER_STATUS.includes(newStatus)) {
        throw new AppError("Invalid order status", 400, "fail")
    }
    if (adminNote !== undefined) {
        if (typeof adminNote !== "string" || adminNote.length > 1000) {
            throw new AppError("Invalid admin note", 400, "fail")
        }
    }
    return { newStatus, adminNote }
}

module.exports = {
=======
const mongoose=require("mongoose")
const AppError=require("../utils/AppError")
const ORDER_STATUS=["pending","confirmed","processing","shipped","delivered","cancelled","returned"]
const PAYMENT_STATUS=["pending","paid","failed","refunded"]
const PAYMENT_METHODS=["cash","stripe","paypal","paymob"]
const SORT_FIELDS=["createdAt","totalPrice","status","paymentStatus"]

const validateObjectId=(id)=>{
    if(!mongoose.Types.ObjectId.isValid(id)){
        throw new AppError("Invalid order ID",400,"fail")
    }
}

const validateOrderQuery=(query)=>{
    const {status,paymentStatus,paymentMethod,from,to,sort}=query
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
    const sortValue= typeof sort==="string" && sort.trim() ? sort.trim():"-createdAt"
    const sortField=sortValue.startsWith("-")?sortValue.slice(1):sortValue
    if(!SORT_FIELDS.includes(sortField)){
        throw new AppError("Invalid sort field",400,"fail")
    }
    const sortOptions={ [sortField]:sortValue.startsWith("-")?-1:1}
    const reqPage=Number.parseInt(query.page,10)
    const reqLimit=Number.parseInt(query.limit,10)
    const page=Number.isInteger(reqPage)&&reqPage>0?reqPage:1
    const limit=Number.isInteger(reqLimit)&&reqLimit>0?Math.min(reqLimit, 100):10
    const skip=(page-1)*limit

    return {filter,sortOptions,page,limit,skip}
}

const validateStatusUpdate=(body)=>{
    const {status,adminNote}=body || {}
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
    return {newStatus,adminNote}
}

module.exports={
>>>>>>> 62c2eae801d4d55d63d81bd06d8cacdcd5b63b8c
    validateObjectId,
    validateOrderQuery,
    validateStatusUpdate
}