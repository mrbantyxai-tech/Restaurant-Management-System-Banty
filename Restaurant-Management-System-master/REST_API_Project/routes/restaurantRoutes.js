import express from "express";
import { addRestaurant, getRestaurant, getSingleRestaurant, updateRestaurant, deleteRestaurant } from "../controllers/restaurantController.js";
import restaurantValidator from "../validators/restaurantValidator.js";
import handleValidationErrors from "../validators/validate.js";

const restaurantRouter = express.Router();

restaurantRouter
    .post("/", restaurantValidator, handleValidationErrors, addRestaurant)
    .get("/", getRestaurant)
    .get("/:id", getSingleRestaurant)
    .put("/:id", updateRestaurant)
    .delete("/:id", deleteRestaurant)

export default restaurantRouter;