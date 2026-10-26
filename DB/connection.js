const mongoose = require('mongoose');
// Connect to MongoDB
const connectDB = async () => {
    try{
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected successfully");
    } catch (error) {
        console.error("MongoDB connection failed:", error);
        process.exit(1);
    }
}
module.exports = connectDB;


// Test the connection and create a sample user
// const User = mongoose.model('User', new mongoose.Schema({
//      name: String,
//      email: String
// }));

// async function test() {
//      await User.create({ name: 'Ali', email: 'ali@example.com' });
//      console.log(await User.find());
// }
//    test();