// Controller functions for drivers. See Part 8, endpoints 21-25.
import { driverModel } from "../models/Driver.js";
import { validatedQuery } from "../middleware/validators.js";

//21. GET /api/drivers-----> list drivers with optional filters, sorting, and pagination
export const getDrivers = async (req, res) => {
    // filter holds only the fields that were sent: isAvailable and vehicle
    const { sort, page, limit, ...filter } = validatedQuery(req);
    const skip = (page - 1) * limit;

    //1. Query the database
    const [drivers, total] = await Promise.all([
        driverModel.find(filter).sort(sort).skip(skip).limit(limit),
        driverModel.countDocuments(filter),
    ]);

    //2. Return standard response shape
    res.json({
        success: true,
        data: drivers,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
            hasPrevPage: page > 1,
        },
    });
};
