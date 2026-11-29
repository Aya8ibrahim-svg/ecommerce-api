const express = require("express");
const router = express.Router();

const  {forgotPassword}  = require("../controllers/auth.controller");

router.post("/forgotPassword/send-otp", forgotPassword);

module.exports = router;
