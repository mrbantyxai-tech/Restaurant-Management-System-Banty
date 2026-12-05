import DeliveryPartner from '../models/deliveryPartner.models.js'
import bcrypt from 'bcrypt'

export const registerPartner = async (req, res, next) => {

    try {
        const { name, email, phone, password, vehicleType, vehicleNumber, licenseNumber, city, longitude, latitude } = req.body

        const partnerExists = await DeliveryPartner.findOne({
            $or: [{ email }, { phone }, { licenseNumber }]
        })

        if (partnerExists) {
            return res.status(400).json({
                success: false,
                message: "A delivery partner with this email, phone, or license number already exists.",

            })
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        const partner = await DeliveryPartner.create({
            name,
            email,
            phone,
            password: hashedPassword,
            vehicleType,
            vehicleNumber,
            licenseNumber,
            city,
            profileImage: req.file ? req.file.filename : null,
            currentLocation: longitude && latitude ? {
                type: "Point",
                coordinates: [parseFloat(longitude), parseFloat(latitude)]
            } : undefined
        })

        if (!partner) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields, including vehicle registration and license identifiers."
            });
        }

        const result = partner.toObject()

        delete result.password;

        res.status(201).json({
            success: true,
            message: "Delivery Partner registered successfully....!!",
            data: result
        })

    } catch (error) {
        next(error)
    }
}

export const updatePartner = async (req, res, next) => {
    try {

        const id = req.params.id || req.query.id;

        const { isActive, vehicleType, city, longitude, latitude, name, phone } = req.body

        let updateData = {};

        if (name) updateData.name = name;
        if (phone) updateData.phone = phone;
        if (vehicleType) updateData.vehicleType = vehicleType;
        if (city) updateData.city = city;

        if (isActive !== undefined) {
            updateData.isActive = isActive === "true" || isActive === true;
        }

        if (longitude !== undefined && latitude !== undefined) {
            updateData.currentLocation = {
                type: "Point",
                coordinates: [parseFloat(longitude), parseFloat(latitude)]
            };
        }

        if (req.file) {
            updateData.profileImage = req.file.filename;
        }

        const updatedPartner = await DeliveryPartner.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedPartner) {
            return res.status(404).json({
                success: false,
                message: "Delivery partner not found."
            })
        }

        res.status(200).json({
            success: true,
            message: "Delivery Partner updated successfully...!!",
            data: updatedPartner
        })

    } catch (error) {
        next(error)
    }
}


export const getAllPartners = async (req, res, next) => {

    try {
        const { search, city, vehicleType, isActive, sort, order } = req.query;

        let queryObj = {};

        if (search) {
            queryObj.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
            ]
        }

        if (city) {
            queryObj.city = { $regex: city, $options: "i" };
        }

        if (vehicleType) {
            queryObj.vehicleType = vehicleType;
        }

        if (isActive) {
            queryObj.isActive = isActive === "true";
        }

        let sortObj = {};

        if (sort) {
            const sortOrder = order === 'desc' ? -1 : 1;
            sortObj[sort] = sortOrder;
        } else {
            sortObj.createdAt = -1;
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const totalPartners = await DeliveryPartner.countDocuments(queryObj);

        const partners = await DeliveryPartner.find(queryObj).select("-password").sort(sortObj).skip(skip).limit(limit)

        res.status(200).json({
            success: true,
            message: "Delivery partners retrieved successfully...!!",
            pagination: {
                totalItems: totalPartners,
                currentpage: page,
                totalPages: Math.ceil(totalPartners / limit),
                itemsPerPage: limit
            },
            count: partners.length,
            data: partners
        })

    } catch (error) {
        next(error)
    }
}


export const getPartnerById = async (req, res, next) => {
    try {

        const { id } = req.params

        const partner = await DeliveryPartner.findById(id).select("-password")

        if (!partner) {
            return res.status(404).json({
                success: false,
                message: "Partner not found...!!"
            })
        }

        res.status(200).json({
            success: true,
            message: "Partner retrieved successfully....!!",
            data: partner
        })

    } catch (error) {
        next(error)
    }
}

export const deletePartner = async (req, res, next) => {
    try {

        const { id } = req.params

        const partner = await DeliveryPartner.findByIdAndDelete(id)

        if (!partner) {
            return res.status(404).json({
                success: false,
                message: "Partner not found...!!"
            })
        }

        res.status(200).json({
            success: true,
            message: "Partner deleted successfully....!!",
        })

    } catch (error) {
        next(error)
    }

}