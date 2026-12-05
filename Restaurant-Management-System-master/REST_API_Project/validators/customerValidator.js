import { body } from "express-validator";

const customerValidator = [
    body("name").trim().notEmpty().withMessage("Name is required.").bail().isLength({ min: 2 }).withMessage("Name must be at least 2 characters long."),
    body("email").trim().notEmpty().withMessage("Email is required.").bail().isEmail().withMessage("Please provide a valid email structure.").normalizeEmail(),
    body("phone").trim().notEmpty().withMessage("Phone number is required.").bail().isLength({ min: 10 }).withMessage("Phone number must be at least 10 numbers long."),
    body("password").notEmpty().withMessage("Password is required.").bail().isLength({ min: 6 }).withMessage("Password must be at least 6 characters long."),
    body("address").trim().notEmpty().withMessage("Address street location is required."),
    body("city").trim().notEmpty().withMessage("City is required.")
]

export default customerValidator;