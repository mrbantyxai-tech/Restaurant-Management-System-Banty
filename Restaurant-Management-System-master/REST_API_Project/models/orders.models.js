import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({

    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true,
    },

    restaurantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Restaurant",
        required: true,
    },

    items: [
        {
            foodId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Food",
                required: true,
            },

            quantity: {
                type: Number,
                required: true,
                min: 1,
                default: 1
            },

            price: {
                type: Number,
                required: true,
                min: 0
            }

        },
    ],

    deliveryPartnerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "DeliveryPartner",
        default: null,
    },

    totalAmount: {
        type: Number,
        required: true,
        min: 0,
    },

    deliveryAddress: {
        type: String,
        required: true,
        trim: true
    },

    paymentMode: {
        type: String,
        enum: ["COD", "UPI", "Card"],
        required: true,
    },


    status: {
        type: String,
        enum: [
            "Placed",
            "Preparing",
            "Out for Delivery",
            "Delivered",
            "Confirmed",
            "Cancelled",
        ],
        default: "Placed",
    },


}, { timestamps: true });

export default mongoose.model("Order", orderSchema);