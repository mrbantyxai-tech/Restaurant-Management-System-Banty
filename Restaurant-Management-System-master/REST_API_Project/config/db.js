import mongoose from "mongoose";

const connectDB = async() => {
    try {
        let res = await mongoose.connect(process.env.MONGODB_URI)
        console.log('MongoDB Connected! :', res.connection.host);
        
    }catch(err){
        console.log('MongoDB connection error : ', err);
    }
}

export default connectDB;