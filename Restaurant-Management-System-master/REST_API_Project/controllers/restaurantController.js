import Restaurant from '../models/restaurant.models.js'

export const addRestaurant = async (req, res, next) => {
    try {
        
        const { restaurantName, ownerName, email, phone, address, city, description, isActive } = req.body
        
        const existingRestaurant = await Restaurant.findOne({ $or: [{ email }, { phone }] })
        
        if (existingRestaurant) {
            return res.status(400).json({
                success: false,
                message: "A restaurant with this email or phone number already exists."
            })
        }

        const restaurant = await Restaurant.create({
            restaurantName,
            ownerName,
            email,
            phone,
            address,
            city,
            description: description || "",
            restaurantImage: req.restaurantImage ? req.restaurantImage.filename : null,
            rating: req.rating ? req.rating : 0,
            isActive: isActive ?? true
        })



        const result = restaurant.toObject();

        res.status(201).json({
            success: true,
            message: "Restaurant added sucessfully.",
            data: result
        })

    } catch (err) {
        next(err)
    }
}

export const getRestaurant = async (req, res, next) => {
    try {

        const { search, city, sort, order } = req.query;

        let queryObj = {};

        if (search) {
            queryObj.$or = [
                { name: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } }
            ]
        }

        if (city) {
            queryObj.city = { $regex: city, $options: "i" }
        }

        let sortObj = {};

        if (sort) {
            const sortOrder = order === 'desc' ? -1 : 1;
            sortObj[sort] = sortOrder;
        }
        else {
            sortObj.createdAt = -1;
        }

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 5;
        const skip = (page - 1) * limit;

        const restaurants = await Restaurant.find(queryObj).sort(sortObj).skip(skip).limit(limit);

        res.status(200).json({
            success: true,
            message: "Restaurant retrived successfully...!!",
            data: restaurants
        })

    } catch (error) {
        next(error)
    }
}

export const getSingleRestaurant = async (req, res, next) => {
    try {
        const { id } = req.params;

        const restaurants = await Restaurant.findById(id)

        if (!restaurants) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Restaurant details fetched successfully....!!",
            data: restaurants
        })

    } catch (error) {
        next(error)
    }
}

export const updateRestaurant = async (req, res, next) => {
    try {
        
        const { id } = req.params;
        
        if(req.file){
            req.body.restaurantImage = req.file.filename
        }

        const updatedRestaurant = await Restaurant.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true
        })

        if(!updatedRestaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found."
            })
        }

        res.status(200).json({
            success: true,
            message: "Restaurant profile updated successfully...!!",
            data: updatedRestaurant
        })

    } catch (error) {
        next(error)
    }
}


export const deleteRestaurant = async (req, res, next) => {
    
    try {
        
        const { id } = req.params;
    
        const deletedRestaurant = await Restaurant.findByIdAndDelete(id);
    
        if(!deletedRestaurant){
            return res.status(404).json({
                success: false,
                message: "Restaurant not found."
            })
        }
    
        res.status(200).json({
            success: true,
            message: "Restaurant deleted successfully...!!"
        })
        
    } catch (error) {
        next(error)
    }

}