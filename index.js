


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

app.get("/",(req,res) => {
    res.json({message: "API is running"})
});

const PORT = process.env.PORT || 3000;
app.listen(PORT,() => {
    console.log(`Server running on port ${PORT}`);
    
}) 