import { body } from "express-validator";

const foodValidator = [
    body("restaurantId").notEmpty().withMessage("Food item must contain a restaurantId string reference.").bail().isMongoId().withMessage("Invalid database Restaurant ID layout format."),
    body("foodTitle").trim().notEmpty().withMessage("Food name is required."),
    body("description").trim().notEmpty().withMessage("Food description details are required."),
    body("price").notEmpty().withMessage("Price is required.").bail().isFloat({ min: 0 }).withMessage("Price must be a positive number value."),
    body("category").trim().notEmpty().withMessage("Category is required")
];

export default foodValidator;
