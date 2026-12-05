import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import customerRouter from "./routes/customerRoutes.js";
import restaurantRouter from "./routes/restaurantRoutes.js";
import foodRouter from "./routes/foodRoutes.js";
import orderRouter from "./routes/ordersRoutes.js";
import deliveryPartnerRouter from "./routes/deliveryPartnerRoutes.js";
import dns from "dns";
import errorHandler from "./middleware/errorHandler.js";
import cors from 'cors'
import dashboardRouter from "./routes/dashboardRoutes.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

dotenv.config();

const app = express();
app.set("view engine", "ejs");
app.set("views", "./views")

app.use(cors({
  origin: "*"
}))

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(express.static("public"))

const PORT = process.env.PORT || 5000;


app.get("/", (req, res) => res.redirect("/dashboard"))
app.get("/health", (req, res) => res.json({ success: true, status: "ok", uptime: Math.round(process.uptime()) }))

app.use("/api/customers", customerRouter)
app.use("/api/restaurants", restaurantRouter)
app.use("/api/foods", foodRouter)
app.use("/api/orders", orderRouter)
app.use("/api/deliveryPartner", deliveryPartnerRouter)
app.use("/dashboard", dashboardRouter)

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  })
})

app.use(errorHandler)

const serverStart = async () => {
  await connectDB()
  app.listen(PORT, (err) => {
    err
      ? console.log(err)
      : console.log(`Server started on : http://localhost:${PORT}`);
  });
}

serverStart();