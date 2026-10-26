const mongoose = require('mongoose')
const otpSchema = new mongoose.Schema(
{
    email:{
        type: String,
        required: true,
    },
    otp:{
        type: String,
        required: true,
    },
    expriesAt:{
        type: Date,
        required: true,
    },
    userDate:{
        type: Object,
        required:false,
    },
},
    {
      timestamps:true,
    }
);
const OTP = mongoose.modle( 'OTP', otpSchema);
module.exports = OTP;
