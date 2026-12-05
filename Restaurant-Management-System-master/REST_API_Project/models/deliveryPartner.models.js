import mongoose from "mongoose";

const deliveryPartnerSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    trim: true,
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },

  phone: {
    type: String,
    required: true,
    unique: true,
  },

  password: {
    type: String,
    required: true
  },

  vehicleType: {
    type: String,
    enum: ["Bike", "Scooter", "Bicycle"],
    required: true,
  },

  vehicleNumber: {
    type: String,
    trim: true,
  },

  licenseNumber: {
    type: String,
    trim: true,
    unique: true,
  },

  city: {
    type: String,
    trim: true,
    lowercase: true,
    required: true
  },

  isActive: {
    type: Boolean,
    default: true,
  },

  profileImage: {
    type: String,
    default: null,
  },

  currentLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // Expects format: [longitude, latitude]
      default: [0, 0] // Default starting point coordinate array matrix placeholder
    }
  }

}, { timestamps: true });

deliveryPartnerSchema.index({ currentLocation: "2dsphere" });

export default mongoose.model("DeliveryPartner", deliveryPartnerSchema);
