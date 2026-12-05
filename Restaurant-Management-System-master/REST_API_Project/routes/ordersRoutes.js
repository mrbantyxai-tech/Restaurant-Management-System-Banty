import express from "express";
import { placeOrder, getAllOrders, getSingleOrder, updateOrderStatus, cancelOrder } from "../controllers/ordersController.js";
import orderValidator from "../validators/ordersValidator.js";
import handleValidationErrors from "../validators/validate.js";

const orderRouter = express.Router()

orderRouter
    .post("/", orderValidator, handleValidationErrors, placeOrder)
    .get("/:id", getSingleOrder)
    .get("/", getAllOrders)
    .put("/:id", updateOrderStatus)
    .put("/", updateOrderStatus)
    .delete("/:id", cancelOrder)

export default orderRouter;
