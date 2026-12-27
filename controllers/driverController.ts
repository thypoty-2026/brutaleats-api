// Controller functions for drivers. See Part 8, endpoints 21-25.
import { driverModel } from "../models/Driver.ts";
import { orderModel, type OrderStatus } from "../models/Order.ts";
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

// An order is active until it is delivered or cancelled
const ACTIVE_STATUSES: OrderStatus[] = ['pending', 'preparing'];

const sendError = (res: Response, status: number, error: string): void => {
    res.status(status).json({ success: false, error });
};

const hasActiveOrder = (driverId: string) =>
    orderModel.exists({ driver: driverId, status: { $in: ACTIVE_STATUSES } });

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

//23. PATCH /api/drivers/:id-----> change a driver
export const updateDriver = async (req: Request<{ id: string }>, res: Response) => {
    const changes = validatedBody<Partial<DriverInput>>(req);

    const driver = await driverModel.findById(req.params.id);
    if (!driver) {
        return sendError(res, 404, 'Driver not found');
    }
    if (changes.isAvailable && (await hasActiveOrder(req.params.id))) {
        return sendError(res, 400, 'Driver has an active order and cannot become available.');
    }

    driver.set(changes);
    try {
        await driver.save();
    } catch (error) {
        if (isDuplicatePhone(error)) return sendError(res, 400, 'Phone already exists');
        throw error;
    }

    res.json({ success: true, data: driver });
};

//24. DELETE /api/drivers/:id-----> delete a driver
export const deleteDriver = async (req: Request<{ id: string }>, res: Response) => {
    if (await hasActiveOrder(req.params.id)) {
        return sendError(res, 400, 'Driver has an active order and cannot be deleted.');
    }

    const driver = await driverModel.findByIdAndDelete(req.params.id);
    if (!driver) {
        return sendError(res, 404, 'Driver not found');
    }

    res.json({ success: true, message: 'Driver deleted successfully' });
};

//25. PATCH /api/orders/:id/driver-----> give an order to a driver
export const assignDriver = async (req: Request<{ id: string }>, res: Response) => {
    const { driver: driverId } = validatedBody<{ driver: string }>(req);

    const order = await orderModel.findById(req.params.id);
    if (!order) {
        return sendError(res, 404, 'Order not found');
    }
    if (!ACTIVE_STATUSES.includes(order.status)) {
        return sendError(res, 400, `Cannot assign a driver to a ${order.status} order.`);
    }
    if (order.driver) {
        return sendError(res, 400, 'Order already has a driver.');
    }
    if (!(await driverModel.exists({ _id: driverId }))) {
        return sendError(res, 404, 'Driver not found');
    }

    // Check and mark the driver busy in one step, so two orders cannot take the same driver
    const driver = await driverModel.findOneAndUpdate(
        { _id: driverId, isAvailable: true },
        { isAvailable: false },
    );
    if (!driver) {
        return sendError(res, 400, 'Driver is not available.');
    }

    // The order may have changed since it was read above
    const updated = await orderModel
        .findOneAndUpdate(
            { _id: order._id, driver: null, status: { $in: ACTIVE_STATUSES } },
            { driver: driver._id },
            { returnDocument: 'after' },
        )
        .populate('restaurant', 'name')
        .populate('driver', 'name phone');

    if (!updated) {
        await driverModel.findByIdAndUpdate(driver._id, { isAvailable: true });
        return sendError(res, 400, 'Order changed. Please try again.');
    }

    res.json({ success: true, data: updated });
};
