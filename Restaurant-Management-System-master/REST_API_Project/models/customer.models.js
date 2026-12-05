import mongoose from "mongoose";

const customerSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    phone: {
        type: String,
        required: true,
        unique: true,
        min: 10
    },

    password: {
        type: String,
        required: true,
        min: 6
    },
    
    profileImage: {
        type: String,
        default: null
    },
    
    address: {
        type:String,
        required:true,
        trim: true
    },

    city: {
        type:String,
        required:true,
        trim: true
    }


}, {timestamps:true})

export default mongoose.model("Customer", customerSchema);