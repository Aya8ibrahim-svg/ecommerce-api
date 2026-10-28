


const dotenv = require("dotenv");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const app = express();


dotenv.config();
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());
app.use(cookieParser());

const errorHandler=require("./middleware/errorHandler")

app.get("/",(req,res) => {
    res.json({message: "API is running"})
});


///Error Handling
app.use(errorHandler)

const PORT = process.env.PORT || 5000;

app.listen(PORT,() => {
    console.log(`Server running on port ${PORT}`);
    
}) 