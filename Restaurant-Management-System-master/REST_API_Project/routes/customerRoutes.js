import express from "express";
import { registerCustomer, loginCustomer, getAllCustomers, getCustomer, updateCustomer, deleteCustomer } from "../controllers/customerController.js";
import customerValidator from "../validators/customerValidator.js";
import handleValidationErrors from "../validators/validate.js";

const customerRouter = express.Router();

customerRouter
    .post("/", customerValidator, handleValidationErrors, registerCustomer)
    // .post("/", customerValidator, handleValidationErrors, loginCustomer)
    .get("/", getAllCustomers)
    .get("/:id", getCustomer)
    .put("/:id", updateCustomer)
    .delete("/:id", deleteCustomer)

export default customerRouter;