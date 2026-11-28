const User = require("../models/User");
const OTP = require("../models/OTP.model")

async function register(req, res) {
  try {
    const { username, email, password, phone } = req.body;
    const usernameVerify = username.trim().toLowerCase();
    const emailVerify = email.trim().toLowerCase();                        //دول اللي من خلالهم بعمل شيك علي المستخدم
    
    const existingUser = await User.findOne({
      $or: [{ email:emailVerify} , { username:usernameVerify}]
    });

    if (existingUser) {
      return res.status(400).json({
        message: "Email or username already exists",
      });
    }

    const now = new Date();
    const otpCode = Math.floor(Math.random()*900000 + 100000).toString();
    const expiresAt = new Date(now.getTime()+10*60*1000) ;

    const userData = JSON.stringify({
        username:usernameVerify,
        email:emailVerify,
        password,
        phone
    })
    const otpRecord = await OTP.create({
        otp:otpCode,
        email:emailVerify,
        userData,
        expiresAt,
        purpose:"register",               
    })
    return res.status(201).json({
        message:"OTP sent to your email, please verify your account"
    });
  } catch (error) {
    console.log(error);
    return res.status(400).json({ error: error.message || error });
  }
}

module.exports = { register };
