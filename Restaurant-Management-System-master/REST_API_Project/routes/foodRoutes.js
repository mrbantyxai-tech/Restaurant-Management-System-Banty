import express from "express";
import { addFood, updateFood, getAllfoods, getSingleFood, deleteFood } from "../controllers/foodControllers.js";
import foodValidator from "../validators/foodValidaor.js";
import handleValidationErrors from "../validators/validate.js";

const foodRouter = express.Router()

foodRouter
    .post("/", foodValidator, handleValidationErrors, addFood)
    .get("/", getAllfoods)
    .get("/:id", getSingleFood)
    .put("/:id", updateFood)
    .delete("/:id", deleteFood)

export default foodRouter;