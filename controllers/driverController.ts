// Controller functions for drivers. See Part 8, endpoints 21-25.
import { driverModel } from "../models/Driver.ts";
import { validatedBody, validatedQuery } from "../middleware/validators.ts";
import type { ListQuery } from "../middleware/validators.ts";
import type { Request, Response } from "express";

type Vehicle = 'motorbike' | 'tuktuk' | 'car';
type DriverQuery = ListQuery & { isAvailable?: boolean; vehicle?: Vehicle };

interface DriverInput {
    name: string;
    phone: string;
    vehicle: Vehicle;
    isAvailable?: boolean;
}

const sendError = (res: Response, status: number, error: string): void => {
    res.status(status).json({ success: false, error });
};

// MongoDB error 11000: the unique index on phone already has this value
const isDuplicatePhone = (error: unknown) => (error as { code?: number }).code === 11000;

//21. GET /api/drivers-----> list drivers with optional filters, sorting, and pagination
export const getDrivers = async (req: Request, res: Response) => {
    // filter holds only the fields that were sent: isAvailable and vehicle
    const { sort, page, limit, ...filter } = validatedQuery<DriverQuery>(req);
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

//22. POST /api/drivers-----> add a driver
export const createDriver = async (req: Request, res: Response) => {
    try {
        const driver = await driverModel.create(validatedBody<DriverInput>(req));
        res.status(201).json({ success: true, data: driver });
    } catch (error) {
        if (isDuplicatePhone(error)) return sendError(res, 400, 'Phone already exists');
        throw error;
    }
};
