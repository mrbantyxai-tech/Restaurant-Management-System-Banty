import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import Customer from '../models/customer.models.js'
import Restaurant from '../models/restaurant.models.js'
import Food from '../models/food.models.js'
import Order from '../models/orders.models.js'
import DeliveryPartner from '../models/deliveryPartner.models.js'


// The search boxes use MongoDB’s $regex. If someone types ( or *, the regex breaks or behaves strangely. This helper escapes such special characters.

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


// After every create, update or delete, you redirect back to the dashboard and show a green or red message. This one function does that, so you write the redirect once.

const redirectWithMessage = (res, key, message, tab) => {
    res.redirect(`/dashboard?${key}=${encodeURIComponent(message)}#${tab}`)
}


// When something goes wrong (a validation error, or a duplicate email which Mongo reports as error code 11000), you want a friendly red message, not a crash.

const handleFormError = (res, error, tab) => {
    if (error.code === 11000) {
        const field = Object.keys(error.keyPattern || {}).join(", ") || "value"
        return redirectWithMessage(res, "error", `This ${field} already exists.`, tab)
    }
    if (error.name === "ValidationError") {
        return redirectWithMessage(res, "error", Object.values(error.errors)[0].message, tab)
    }

    console.error(error);

    return redirectWithMessage(res, "error", "Something went wrong. Please try again.", tab)

}


// In orders and foods, restaurantId is sometimes a populated object and sometimes a plain id. A helper that turns either into a string avoids confusion later.

const getId = (val) => {
    if (val === null || val === undefined) return "";
    if (val._id) return String(val._id);
    return String(val);
}

// Numbers for the Overview tab: revenue, status split, best restaurants and best selling foods.
// Cancelled orders are left out of revenue / rankings.
const getStats = async () => {
    const [totals, byStatus, topRestaurants, topFoods, activePartners] = await Promise.all([
        Order.aggregate([
            { $match: { status: { $ne: "Cancelled" } } },
            { $group: { _id: null, revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } }
        ]),
        Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        Order.aggregate([
            { $match: { status: { $ne: "Cancelled" } } },
            { $group: { _id: "$restaurantId", revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } },
            { $sort: { revenue: -1 } },
            { $limit: 5 },
            { $lookup: { from: "restaurants", localField: "_id", foreignField: "_id", as: "r" } },
            { $project: { revenue: 1, orders: 1, name: { $ifNull: [{ $first: "$r.restaurantName" }, "Deleted restaurant"] } } }
        ]),
        Order.aggregate([
            { $match: { status: { $ne: "Cancelled" } } },
            { $unwind: "$items" },
            { $group: { _id: "$items.foodId", qty: { $sum: "$items.quantity" } } },
            { $sort: { qty: -1 } },
            { $limit: 5 },
            { $lookup: { from: "foods", localField: "_id", foreignField: "_id", as: "f" } },
            { $project: { qty: 1, name: { $ifNull: [{ $first: "$f.foodTitle" }, "Deleted item"] } } }
        ]),
        DeliveryPartner.countDocuments({ isActive: true })
    ]);

    const revenue = totals[0]?.revenue || 0;
    const paidOrders = totals[0]?.orders || 0;
    const statusCounts = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));

    return {
        revenue,
        avgOrder: paidOrders ? revenue / paidOrders : 0,
        pending: (statusCounts["Placed"] || 0) + (statusCounts["Confirmed"] || 0) + (statusCounts["Preparing"] || 0),
        statusCounts,
        topRestaurants,
        topFoods,
        activePartners
    };
}

export const renderDashboard = async (req, res) => {
    try {
        const customerSearch = String(req.query.customerSearch || "").trim();
        const restaurantSearch = String(req.query.restaurantSearch || "").trim();
        const foodSearch = String(req.query.foodSearch || "").trim();
        const partnerSearch = String(req.query.partnerSearch || "").trim();
        const orderStatus = String(req.query.orderStatus || "").trim();

        const customerFilter = customerSearch ? {
            $or: ["name", "email", "phone", "city"].map((field) => (
                {
                    [field]: { $regex: escapeRegex(customerSearch), $options: "i" }
                }
            ))
        } : {};

        const restaurantFilter = restaurantSearch ? {
            $or: ["restaurantName", "ownerName", "city"].map((field) => (
                {
                    [field]: { $regex: escapeRegex(restaurantSearch), $options: "i" }
                }
            ))
        } : {};

        const foodFilter = foodSearch ? {
            $or: ["foodTitle", "category"].map((field) => (
                {
                    [field]: { $regex: escapeRegex(foodSearch), $options: "i" }
                }
            ))
        } : {};

        const partnerFilter = partnerSearch ? {
            $or: ["name", "email", "vehicleNumber", "city"].map((field) => (
                {
                    [field]: { $regex: escapeRegex(partnerSearch), $options: "i" }
                }
            ))
        } : {};

        const orderFilter = orderStatus ? { status: orderStatus } : {};

        const { editCustomer, editRestaurant, editFood, editPartner } = req.query;
        const message = String(req.query.message || "");
        const error = String(req.query.error || "");

        const [customers, restaurants, foods, partners, orders, editingCustomer, editingRestaurant, editingFood, editingPartner, customerCount, restaurantCount, foodCount, orderCount, partnerCount, allCustomers, allRestaurants, allFoods, stats, allPartners] = await Promise.all([
            Customer.find(customerFilter).select("-password").sort({ createdAt: -1 }).lean(),
            Restaurant.find(restaurantFilter).sort({ createdAt: -1 }).lean(),
            Food.find(foodFilter).populate("restaurantId", "restaurantName").sort({ createdAt: -1 }).lean(),
            DeliveryPartner.find(partnerFilter).select("-password").sort({ createdAt: -1 }).lean(),
            Order.find(orderFilter).populate("customerId", "name phone").populate("restaurantId", "restaurantName").populate("items.foodId").populate("deliveryPartnerId", "name vehicleType").sort({ createdAt: -1 }).limit(50).lean(),
            editCustomer && mongoose.isValidObjectId(editCustomer) ? Customer.findById(editCustomer).select("-password").lean() : null,
            editRestaurant && mongoose.isValidObjectId(editRestaurant) ? Restaurant.findById(editRestaurant).lean() : null,
            editFood && mongoose.isValidObjectId(editFood) ? Food.findById(editFood).lean() : null,
            editPartner && mongoose.isValidObjectId(editPartner) ? DeliveryPartner.findById(editPartner).select("-password").lean() : null,
            Customer.countDocuments(),
            Restaurant.countDocuments(),
            Food.countDocuments(),
            Order.countDocuments(),
            DeliveryPartner.countDocuments(),
            Customer.find({}).select("name phone address").sort({ name: -1 }).lean(),
            Restaurant.find({}).select("restaurantName city").sort({ restaurantName: -1 }).lean(),
            Food.find({ isAvailable: true }).select("foodTitle price restaurantId").lean(),
            getStats(),
            DeliveryPartner.find({ isActive: true }).select("name vehicleType city").sort({ name: 1 }).lean()
        ])

        res.render("dashboard", {
            counts: {
                customers: customerCount,
                restaurants: restaurantCount,
                foods: foodCount,
                orders: orderCount,
                partners: partnerCount,
            },
            orders,
            customers,
            restaurants,
            foods,
            partners,
            customerSearch,
            restaurantSearch,
            foodSearch,
            partnerSearch,
            orderStatus,
            editingCustomer,
            editingRestaurant,
            editingFood,
            editingPartner,
            allCustomers,
            allRestaurants,
            allFoods,
            allPartners,
            stats,
            message,
            error
        })
    } catch (error) {
        console.error(error);
        res.status(500).render("dashboard", {
            error: "Could not load the dashboard. Please try again.",
        });
    }
}

export const createCustomer = async (req, res) => {
    try {

        const { name, email, phone, password, address, city } = req.body;

        if (!password || password.length < 6) {
            return redirectWithMessage(res, "error", "Password must be at least 6 characters.", "customers");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await Customer.create({
            name,
            email: email.trim().toLowerCase(),
            phone,
            password: hashedPassword,
            address,
            city
        })

        redirectWithMessage(res, "message", "Customer created successfully !", "customers")

    } catch (error) {
        handleFormError(res, error, "customers");
    }
}

export const updateCustomer = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Entered ID is invalid.", "customers");
        }

        const { name, email, phone, password, address, city } = req.body;

        const update = {
            name,
            email: email.trim().toLowerCase(),
            phone,
            address,
            city
        }

        if (password) {
            if (password.length < 6) {
                return redirectWithMessage(res, "error", "Password must be at least 6 characters.", "customers")
            }

            update.password = await bcrypt.hash(password, 10);
        }

        const updatedCustomer = await Customer.findByIdAndUpdate(id, update, { new: true, runValidators: true })

        if (!updatedCustomer) return redirectWithMessage(res, "error", "Customer not found.", "customers")

        redirectWithMessage(res, "message", "Customer updated successfully.", "customers");

    } catch (error) {
        handleFormError(res, error, "customers")
    }
}

export const deleteCustomer = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Entered ID is invalid.", "customers");
        }

        if (await Order.exists({ customerId: id })) {
            return redirectWithMessage(res, "error", "Cannot delete: this customer has orders.", "customers")
        }

        const deletedCustomer = await Customer.findByIdAndDelete(id);

        if (!deletedCustomer) return redirectWithMessage(res, "error", "Customer not found.", "customers")

        redirectWithMessage(res, "message", "Customer deleted successfully.", "customers");


    } catch (error) {
        handleFormError(res, error, "customers")
    }
}

export const createRestaurant = async (req, res) => {
    try {

        const { restaurantName, ownerName, email, phone, address, city, description, isActive } = req.body;

        await Restaurant.create({
            restaurantName,
            ownerName,
            email: email.trim().toLowerCase(),
            phone,
            address,
            city,
            description,
            isActive: isActive === "true",
        })

        redirectWithMessage(res, "message", "Restaurant created successfully !", "restaurants")


    } catch (error) {
        handleFormError(res, error, "restaurants")
    }
}

export const updateRestaurant = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Entered ID is invalid.", "restaurants");
        }

        const { restaurantName, ownerName, email, phone, address, city, description, isActive } = req.body;

        const update = {
            restaurantName,
            ownerName,
            email: email.trim().toLowerCase(),
            phone,
            address,
            city,
            description,
            isActive: isActive === "true"
        }

        const updatedRestaurant = await Restaurant.findByIdAndUpdate(id, update, { new: true, runValidators: true });

        if (!updatedRestaurant) return redirectWithMessage(res, "error", "Restaurant with this id not found.", "restaurants");

        redirectWithMessage(res, "message", "Restaurant Updated Successfully", "restaurants");

    } catch (error) {
        handleFormError(res, error, "restaurants")
    }
}

export const deleteRestaurant = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Entered ID is invalid.", "restaurants");
        }

        if (await Food.exists({ restaurantId: id })) {
            return redirectWithMessage(res, "error", "Can't Delete: This restaurant has foods", "restaurants")
        }

        if (await Order.exists({ restaurantId: id })) {
            return redirectWithMessage(res, "error", "Can't Delete: This restaurant has Orders", "restaurants")
        }

        const deletedRestaurant = await Restaurant.findByIdAndDelete(id);

        if (!deletedRestaurant) return redirectWithMessage(res, "error", "Restaurant with this id not found.", "restaurants");

        redirectWithMessage(res, "message", "Restaurant Deleted Successfully", "restaurants");

    } catch (error) {
        handleFormError(res, error, "restaurants")
    }
}

export const createFood = async (req, res) => {
    try {

        const { restaurantId, foodTitle, category, price, description, isAvailable } = req.body;

        if (!mongoose.isValidObjectId(restaurantId)) {
            return redirectWithMessage(res, "error", "Invalid Restaurant ID", "foods")
        }

        if (!await Restaurant.exists({ _id: restaurantId })) {
            return redirectWithMessage(res, "error", "Restaurant with this id doesn't exists", "foods")
        }

        const priceNumber = Number(price)

        if (price === "" || !Number.isFinite(priceNumber) || priceNumber < 0) {
            return redirectWithMessage(res, "error", "Please enter valid price", "foods");
        }

        await Food.create({
            restaurantId,
            foodTitle,
            description,
            price: priceNumber,
            category,
            isAvailable: isAvailable === "true"
        })

        redirectWithMessage(res, "message", "Food created successfully", "foods")

    } catch (error) {
        handleFormError(res, error, "foods")
    }
}

export const updateFood = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Food ID is invalid", "foods")
        }

        const { restaurantId, foodTitle, category, price, description, isAvailable } = req.body;

        if (!mongoose.isValidObjectId(restaurantId)) {
            return redirectWithMessage(res, "error", "Invalid Restaurant ID", "foods")
        }

        if (!await Restaurant.exists({ _id: restaurantId })) {
            return redirectWithMessage(res, "error", "Restaurant with this id doesn't exists", "foods")
        }

        const priceNumber = Number(price)

        if (price === "" || !Number.isFinite(priceNumber) || priceNumber < 0) {
            return redirectWithMessage(res, "error", "Please enter valid price", "foods");
        }

        const update = {
            restaurantId,
            foodTitle,
            description,
            price: priceNumber,
            category,
            isAvailable: isAvailable === "true"
        }

        const updatedFood = await Food.findByIdAndUpdate(id, update, { new: true, runValidators: true })

        if (!updatedFood) {
            return redirectWithMessage(res, "error", "Food with this id doesn't exists.", "foods")
        }

        redirectWithMessage(res, "message", "Food updated successfully", "foods")

    } catch (error) {
        handleFormError(res, error, "foods")
    }
}

export const deleteFood = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Food ID is invalid", "foods")
        }

        if (await Order.exists({ "items.foodId": id })) {
            return redirectWithMessage(res, "error", "Can't Delete: This food appears in a order", "foods")
        }

        const deletedFood = await Food.findByIdAndDelete(id)

        if (!deletedFood) {
            return redirectWithMessage(res, "error", "Food with this id doesn't exists.", "foods")
        }

        redirectWithMessage(res, "message", "Food deleted successfully", "foods");

    } catch (error) {
        handleFormError(res, error, "foods")
    }
}

export const createPartner = async (req, res) => {
    try {

        const { name, email, phone, password, vehicleType, vehicleNumber, licenseNumber, city, isActive } = req.body

        if (!password || password.length < 6) {
            return redirectWithMessage(res, "error", "Password must be at least 6 characters.", "partners");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const allowedVehicleType = ["Bike", "Scooter", "Bicycle"];

        if (!allowedVehicleType.includes(vehicleType)) {
            return redirectWithMessage(res, "error", "This vehicle type is not allowed", "partners");
        }

        await DeliveryPartner.create({
            name,
            email: email.trim().toLowerCase(),
            phone,
            password: hashedPassword,
            vehicleType,
            vehicleNumber,
            licenseNumber,
            city,
            isActive: isActive === "true"
        })

        redirectWithMessage(res, "message", "Delivery Partner created successfully", "partners");

    } catch (error) {
        handleFormError(res, error, "partners")
    }
}

export const updatePartner = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Partner ID is invalid", "partners")
        }

        const { name, email, phone, password, vehicleType, vehicleNumber, licenseNumber, city, isActive } = req.body

        const allowedVehicleType = ["Bike", "Scooter", "Bicycle"];

        if (!allowedVehicleType.includes(vehicleType)) {
            return redirectWithMessage(res, "error", "This vehicle type is not allowed", "partners");
        }

        const update = {
            name,
            email: email.trim().toLowerCase(),
            phone,
            vehicleType,
            vehicleNumber,
            licenseNumber,
            city,
            isActive: isActive === "true"
        }

        if (password) {
            if (password.length < 6) {
                return redirectWithMessage(res, "error", "Password must be at least 6 characters.", "partners")
            }

            update.password = await bcrypt.hash(password, 10);
        }

        const updatedPartner = await DeliveryPartner.findByIdAndUpdate(id, update, { new: true, runValidators: true })

        if (!updatedPartner) return redirectWithMessage(res, "error", "Partner with this id doesn't exists", "partners");

        redirectWithMessage(res, "message", "Partner updated successfully", "partners");

    } catch (error) {
        handleFormError(res, error, "partners")
    }
}

export const deletePartner = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Partner ID is invalid", "partners")
        }

        if (await Order.exists({ deliveryPartnerId: id, status: { $nin: ["Delivered", "Cancelled"] } })) {
            return redirectWithMessage(res, "error", "Can't Delete: This partner has active deliveries", "partners")
        }

        const deletedPartner = await DeliveryPartner.findByIdAndDelete(id)

        if (!deletedPartner) return redirectWithMessage(res, "error", "Partner with this id doesn't exists", "partners");

        redirectWithMessage(res, "message", "Partner deleted successfully", "partners");


    } catch (error) {
        handleFormError(res, error, "partners")
    }
}

export const createOrder = async (req, res) => {
    try {

        const { customerId, restaurantId, items, deliveryAddress, paymentMode } = req.body;


        if (!mongoose.isValidObjectId(customerId)) return redirectWithMessage(res, "error", "Customer ID is invalid", "orders");

        if (!mongoose.isValidObjectId(restaurantId)) return redirectWithMessage(res, "error", "Restaurant ID is invalid", "orders");

        if (!await Customer.exists({ _id: customerId })) return redirectWithMessage(res, "error", "Customer not found.", "orders");

        if (!await Restaurant.exists({ _id: restaurantId })) return redirectWithMessage(res, "error", "Restaurant not found.", "orders");

        if (!Array.isArray(items) || items.length === 0) return redirectWithMessage(res, "error", "Please add at least one item", "orders");

        const allowedPaymentMode = ["COD", "UPI", "Card"];

        if (!allowedPaymentMode.includes(paymentMode)) {
            return redirectWithMessage(res, "error", "This payment mode is not allowed.", "orders");
        }

        if (String(deliveryAddress.trim()) === "") {
            return redirectWithMessage(res, "error", "Delivery address could not be empty.", "orders");
        }

        const foodIds = [];

        for (const itm of items) {

            if (!mongoose.isValidObjectId(itm.foodId)) {
                return redirectWithMessage(res, "error", "One of the food items is invalid", "orders");
            }

            const quantity = Number(itm.quantity)

            if (!Number.isInteger(quantity) || quantity < 1) {
                return redirectWithMessage(res, "error", "Quantity must be a whole number of at least 1", "orders");
            }

            foodIds.push(String(itm.foodId));
        }

        const uniqueFoodIds = [...new Set(foodIds)];

        const foods = await Food.find({ _id: { $in: uniqueFoodIds } }).lean();

        if (foods.length !== uniqueFoodIds.length) {
            return redirectWithMessage(res, "error", "One or more food items were not found.", "orders");
        }

        for (const food of foods) {
            if (String(food.restaurantId) !== String(restaurantId)) {
                return redirectWithMessage(res, "error", `${food.foodTitle} does not belong to the selected restaurant.`, "orders");
            }

            if (!food.isAvailable) {
                return redirectWithMessage(res, "error", `${food.foodTitle} is currently unavailable.`, "orders");
            }
        }

        const foodMap = new Map(foods.map(food => [String(food._id), food]))

        const finalItems = [];
        let totalPrice = 0;

        for (const itm of items) {
            const fd = foodMap.get(String(itm.foodId));
            const fdObj = {
                foodId: fd._id,
                quantity: Number(itm.quantity),
                price: fd.price
            }

            totalPrice += fd.price * Number(itm.quantity);

            finalItems.push(fdObj)
        }

        totalPrice = Math.round(totalPrice * 100) / 100;

        await Order.create({
            customerId,
            restaurantId,
            items: finalItems,
            totalAmount: totalPrice,
            deliveryAddress: String(deliveryAddress.trim()),
            paymentMode
        })

        redirectWithMessage(res, "message", "Order placed successFully.", "orders");

    } catch (error) {
        handleFormError(res, error, "orders")
    }
}

export const updateOrderStatus = async (req, res) => {
    try {

        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Order ID is invalid.", "orders")
        }

        const allowedStatus = ["Placed", "Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];

        if (!allowedStatus.includes(status)) {
            return redirectWithMessage(res, "error", "Please select a valid order status.", "orders");
        }

        const order = await Order.findById(id);

        if (!order) {
            return redirectWithMessage(res, "error", "Order not found.", "orders");
        }

        if (order.status === "Cancelled" || order.status === "Delivered") {
            return redirectWithMessage(res, "error", `Can't change status of ${order.status.toLowerCase()} order.`, "orders")
        }

        order.status = status

        await order.save();

        redirectWithMessage(res, "message", "Order status updated successfully", "orders")

    } catch (error) {
        handleFormError(res, error, "orders")
    }
}

export const cancelOrder = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Order ID is invalid.", "orders")
        }

        const order = await Order.findById(id);

        if (!order) {
            return redirectWithMessage(res, "error", "Order not found.", "orders");
        }

        if (order.status === "Cancelled") {
            return redirectWithMessage(res, "error", "Order is already cancelled.", "orders")
        }

        if (order.status === "Delivered") {
            return redirectWithMessage(res, "error", "Can't cancel delivered order.", "orders")
        }

        order.status = "Cancelled";
        await order.save();


        redirectWithMessage(res, "message", "Order cancelled successfully", "orders")

    } catch (error) {
        handleFormError(res, error, "orders")
    }
}

export const assignPartner = async (req, res) => {
    try {

        const { id } = req.params;
        const { partnerId } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return redirectWithMessage(res, "error", "Order ID is invalid.", "orders")
        }

        const order = await Order.findById(id);

        if (!order) return redirectWithMessage(res, "error", "Order not found.", "orders");

        if (order.status === "Cancelled" || order.status === "Delivered") {
            return redirectWithMessage(res, "error", `Can't assign a partner to a ${order.status.toLowerCase()} order.`, "orders")
        }

        // empty value = un-assign
        if (!partnerId) {
            order.deliveryPartnerId = null;
            await order.save();
            return redirectWithMessage(res, "message", "Delivery partner removed from order.", "orders")
        }

        if (!mongoose.isValidObjectId(partnerId)) {
            return redirectWithMessage(res, "error", "Partner ID is invalid.", "orders")
        }

        const partner = await DeliveryPartner.findById(partnerId).select("name isActive").lean();

        if (!partner) return redirectWithMessage(res, "error", "Partner not found.", "orders");
        if (!partner.isActive) return redirectWithMessage(res, "error", `${partner.name} is not active right now.`, "orders");

        order.deliveryPartnerId = partner._id;
        await order.save();

        redirectWithMessage(res, "message", `${partner.name} assigned to the order.`, "orders")

    } catch (error) {
        handleFormError(res, error, "orders")
    }
}
