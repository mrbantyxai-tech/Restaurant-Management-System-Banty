import Food from '../models/food.models.js';

import Restaurant from '../models/restaurant.models.js'

export const addFood = async (req, res, next) => {
    try {

        const { restaurantId, foodTitle, price, category, description, isAvailable } = req.body
        
        const restaurantExist = await Restaurant.findById(restaurantId)

        if (!restaurantExist) {
            return res.status(404).json({
                success: false,
                message: "Cannot add food item: Assigned restaurant does not exist."
            })
        }
        
        const foodItem = await Food.create({
            restaurantId,
            foodTitle,
            description: description || "",
            price: price,
            category,
            foodImage: req.foodImage ? req.foodImage.filename : null,
            isAvailable: isAvailable ?? true,
            rating: req.rating ? req.rating : 0,
        })


        const result = foodItem.toObject();

        res.status(201).json({
            success: true,
            message: "food item added sucessfully.",
            data: result
        })

    } catch (err) {
        next(err)
    }
}


export const getAllfoods = async (req, res, next) => {
    try {

        const { restaurantId, category } = req.query

        let queryObj = {}

        if (restaurantId) queryObj.restaurantId = restaurantId;
        if (category) queryObj.category = { $regex: category, $options: "i" };

        const foods = await Food.find(queryObj).populate("restaurantId", "restaurantName city");

        res.status(200).json({
            success: true,
            message: "Food items retrieved successfully...!!",
            data: foods
        })

    } catch (error) {
        next(error)
    }
}


export const getSingleFood = async (req, res, next) => {
    try {

        const { id } = req.params;

        const food = await Food.findById(id).populate("restaurantId", "restaurantName city address phone")

        if (!food) {
            return res.status(404).json({
                success: false,
                message: "Food item not found."
            })
        }

        res.status(200).json({
            success: true,
            message: "Food item retrieved successfully...!!",
            data: food
        })

    } catch (error) {
        next(error)
    }
}

export const updateFood = async (req, res, next) => {
    try {

        const { id } = req.params;

        if (req.file) {
            req.body.foodImage = req.foodImage.filename
        }

        const updatedFood = await Food.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true
        })

        if (!updatedFood) {
            return res.status(404).json({
                success: false,
                message: "Food item not found"
            })
        }

        res.status(200).json({
            success: true,
            message: "Food items updated successfully...!!",
            data: updatedFood
        })

    } catch (error) {
        next(error)
    }
}

export const deleteFood = async (req, res, next) => {
    try {
        const { id } = req.params;

        const deletedFood = await Food.findByIdAndDelete(id);

        if (!deletedFood) {
            return res.status(404).json({
                success: false,
                message: "Food item not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Food item removed from menu successfully...!!"
        });

    } catch (err) {
        next(err);
    }
};
