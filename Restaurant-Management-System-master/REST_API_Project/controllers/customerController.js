import Customer from "../models/customer.models.js";

import bcrypt from 'bcrypt'

export const registerCustomer = async (req, res, next) => {
    try {

        const { name , email , phone , password , address , city} = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        const customer = await Customer.create({
            name,
            email,
            phone,
            password: hashedPassword,
            profileImage: req.file ? req.file.filename : null,
            address,
            city
        })

        const result = customer.toObject();
        delete result.password;

        res.status(201).json({
            success: true,
            message: "Customer registered successfully...!!",
            data: result,
        });

    } catch (err) {
        next(err);
    }
};

export const loginCustomer = async (req, res, next) => {
    try {

    } catch (err) {
        next(err)
    }
}

export const getAllCustomers = async (req, res, next) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
        const query = {};
        const search = req.query.search?.trim();

        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            query.$or = [
                { name: { $regex: escapedSearch, $options: "i" } },
                { email: { $regex: escapedSearch, $options: "i" } },
                { city: { $regex: escapedSearch, $options: "i" } }
            ];
        }

        const [customers, totalCustomers] = await Promise.all([
            Customer.find(query)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Customer.countDocuments(query)
        ]);

        res.status(200).json({
            success: true,
            message: "Customers retrieved successfully.",
            pagination: {
                totalItems: totalCustomers,
                currentPage: page,
                totalPages: Math.ceil(totalCustomers / limit),
                itemsPerPage: limit
            },
            count: customers.length,
            data: customers
        });
    } catch (err) {
        next(err);
    }
};

export const getCustomer = async (req, res, next) => {

    try {
        const customer = await Customer.findById(req.params.id).select("-password");

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found...!!"
            })
        }

        res.json({
            success: true,
            data: customer
        })

    } catch (err) {
        next(err)
    }

}

export const updateCustomer = async (req , res , next) => {
    try {
        
        const id = req.params.id || req.query.id

        if(!id){
            return res.status(400).json({
                message:"Employee id is required"
            })
        }


        const data = {...req.body}


        if(data.password) data.password = await bcrypt.hash(data.password , 10);

        if(req.profileImage) data.profileImage = req.profileImage.filename

        const customer = await Customer.findByIdAndUpdate(id , data , {returnDocument:"after", runValidators:true}).select("-password")

        if(!customer){
            return res.status(404).json({
                message:"Customer not found."
            })
        }

        res.json({
            success: true,
            message: "Customer updated successfully...!!",
            data: customer
        })

    }catch(err){
        next(err)
    }
}


export const deleteCustomer = async (req , res , next) => {
    try {
        
        const id = req.params.id || req.query.id

        if(!id){
            return res.status(400).json({
                message:"Employee id is required"
            })
        }


        const customer = await Customer.findByIdAndDelete(id)

        if(!customer){
            return res.status(404).json({
                message:"Customer not found."
            })
        }

        res.json({
            success: true,
            message: "Customer deleted successfully...!!",
        })

    }catch(err){
        next(err)
    }
}