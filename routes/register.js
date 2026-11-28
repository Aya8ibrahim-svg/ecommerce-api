const express = require("express")
const router=express.Router()
const {register} =require("../controllers/authController")
const {validateRegister} = require("../validation/registerValidation")

router.post('/auth/register/send-otp',validateRegister ,register);  


module.exports = router;