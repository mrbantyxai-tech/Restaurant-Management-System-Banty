import { body } from "express-validator";

const restaurantValidator = [
    body("restaurantName").trim().notEmpty().withMessage("Restaurant name is required."),
    body("ownerName").trim().notEmpty().withMessage("Owner name is required."),
    body("email").trim().notEmpty().withMessage("Restaurant email is required.").bail().isEmail().withMessage("Invalid restaurant email structure."),
    body("phone").trim().notEmpty().withMessage("Restaurant contact phone number is required."),
    body("address").trim().notEmpty().withMessage("Restaurant physical address is required."),
    body("city").trim().notEmpty().withMessage("City target location is required.")
];

export default restaurantValidator;