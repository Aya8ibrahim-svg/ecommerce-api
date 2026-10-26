require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const connectDB = require("./DB/connection.js");
const app = express();


app.use(cors());
app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

const errorHandler=require("./middleware/errorHandler")

app.get("/",(req,res) => {
    res.json({message: "API is running"})
});


connectDB();
///Error Handling
app.use(errorHandler)


const PORT = process.env.PORT || 5000;
app.listen(PORT,() => {
    console.log(`Sever running on port ${PORT}`);
    
}) 