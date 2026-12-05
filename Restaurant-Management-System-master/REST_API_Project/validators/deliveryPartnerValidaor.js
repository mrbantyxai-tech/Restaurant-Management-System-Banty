import { body } from "express-validator";

const deliveryPartnerValidator = [
    body("name").trim().notEmpty().withMessage("Rider name field is required."),
    body("email").trim().notEmpty().withMessage("Rider registration email is required.").bail().isEmail().withMessage("Invalid email template layout."),
    body("phone").trim().notEmpty().withMessage("Rider contact phone number is required."),
    body("password").notEmpty().withMessage("Password is required.").bail().isLength({ min: 6 }).withMessage("Password must match or exceed 6 characters."),
    body("vehicleNumber").trim().notEmpty().withMessage("Vehicle license plate identification number is required."),
    body("licenseNumber").trim().notEmpty().withMessage("Driver operating license tracking string parameter is required."),
    body("city").trim().notEmpty().withMessage("Primary operating city location parameter is required."),
    body("vehicleType").optional().isIn(["Bike", "Scooter", "Bicycle"]).withMessage("Vehicle type must look like Bike, Scooter, or Cycle.")
];

export default deliveryPartnerValidator;