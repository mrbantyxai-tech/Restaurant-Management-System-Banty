import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
    {

        restaurantName: {
            type: String,
            required: true,
            trim: true
        },
        
        ownerName: {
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
            unique: true
        },

        address: {
            type: String,
            required: true,
            trim: true
        },

        city: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            trim: true
        },

        restaurantImage: {
            type: String,
            default: null
        },

        rating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },

        isActive: {
            type: Boolean,
            default: true
        },

    },

    { timestamps: true }
);


export default mongoose.model("Restaurant", restaurantSchema)

