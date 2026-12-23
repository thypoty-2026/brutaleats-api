// Controller functions for drivers. See Part 8, endpoints 21-25.
import { driverModel } from "../models/Driver.js";

const VALID_VEHICLES = ['motorbike', 'tuktuk', 'car'];
const VALID_SORT = ['name', '-name', 'createdAt', '-createdAt'];

const sendError = (res, status, error) => res.status(status).json({ success: false, error });

//21. GET /api/drivers-----> list drivers with optional filters, sorting, and pagination
export const getDrivers = async (req, res) => {
    const { isAvailable, vehicle, sort = '-createdAt', page = 1, limit = 10 } = req.query; // default: newest first
    const filter = {};

    //1. Validate & apply filters
    if (isAvailable !== undefined) {
        if (isAvailable !== 'true' && isAvailable !== 'false') {
            return sendError(res, 400, 'isAvailable must be either "true" or "false".');
        }
        filter.isAvailable = isAvailable === 'true';
    }

    if (vehicle !== undefined) {
        if (!VALID_VEHICLES.includes(vehicle)) {
            return sendError(res, 400, `Invalid vehicle. Valid vehicles are: ${VALID_VEHICLES.join(', ')}`);
        }
        filter.vehicle = vehicle;
    }

    //2. Validate sorting
    if (!VALID_SORT.includes(sort)) {
        return sendError(res, 400, `Invalid sort option. Valid sort options are: ${VALID_SORT.join(', ')}`);
    }

    //3. Set up pagination options
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10)); // limit between 1 and 100
    const skip = (pageNum - 1) * limitNum;

    //4. Query the database
    const [drivers, total] = await Promise.all([
        driverModel.find(filter).sort(sort).skip(skip).limit(limitNum),
        driverModel.countDocuments(filter),
    ]);

    //5. Return standard response shape
    res.json({
        success: true,
        data: drivers,
        pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
            hasNextPage: pageNum * limitNum < total,
            hasPrevPage: pageNum > 1,
        },
    });
};
