import express from "express";
import { registerPartner, updatePartner, getAllPartners, getPartnerById, deletePartner } from "../controllers/deliveryPartnerController.js";
import deliveryPartnerValidator from "../validators/deliveryPartnerValidaor.js";
import handleValidationErrors from "../validators/validate.js";


const deliveryPartnerRouter = express.Router()

deliveryPartnerRouter
    .post("/", deliveryPartnerValidator, handleValidationErrors, registerPartner)
    .get("/", getAllPartners)
    .get("/:id", getPartnerById)
    .put("/:id", updatePartner)
    .delete("/:id", deletePartner)

export default deliveryPartnerRouter;