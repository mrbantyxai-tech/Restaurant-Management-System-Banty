import express from 'express';

import { renderDashboard, createCustomer, updateCustomer, deleteCustomer,
    createRestaurant, updateRestaurant, deleteRestaurant, createFood, deleteFood, updateFood, createPartner, updatePartner, deletePartner, createOrder, updateOrderStatus, cancelOrder, assignPartner } from '../controllers/dashboardController.js';

const dashboardRouter = express.Router()

dashboardRouter
    .get("/", renderDashboard)
    .post("/customers", createCustomer)
    .post("/customers/:id/update", updateCustomer)
    .post("/customers/:id/delete", deleteCustomer)
    .post("/restaurants", createRestaurant)
    .post("/restaurants/:id/update", updateRestaurant)
    .post("/restaurants/:id/delete", deleteRestaurant)
    .post("/foods", createFood)
    .post("/foods/:id/update", updateFood)
    .post("/foods/:id/delete", deleteFood)
    .post("/partners", createPartner)
    .post("/partners/:id/update", updatePartner)
    .post("/partners/:id/delete", deletePartner)
    .post("/orders", createOrder)
    .post("/orders/:id/status", updateOrderStatus)
    .post("/orders/:id/cancel", cancelOrder)
    .post("/orders/:id/assign", assignPartner)

export default dashboardRouter;