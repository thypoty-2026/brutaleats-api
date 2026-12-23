// Controller functions for drivers. See Part 8, endpoints 21-25.
import mongoose from "mongoose";
import { driverModel } from "../models/Driver.js";
import { orderModel } from "../models/Order.js";

const VALID_VEHICLES = ['motorbike', 'tuktuk', 'car'];
const VALID_SORT = ['name', '-name', 'createdAt', '-createdAt'];
const ACTIVE_STATUS = ['pending', 'preparing']; // an order that is still in progress

const sendError = (res, status, error) => res.status(status).json({ success: false, error });

// phone is unique: MongoDB answers with error code 11000 when it is already used
const isDuplicatePhone = (error) => error?.code === 11000;

const hasActiveOrder = (driverId) => orderModel.exists({ driver: driverId, status: { $in: ACTIVE_STATUS } });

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

//22. POST /api/drivers-----> add a new driver
export const createDriver = async (req, res) => {
    // isAvailable is not taken from the body: a new driver is always available
    const { name, phone, vehicle } = req.body || {};
    const newDriver = new driverModel({ name, phone, vehicle });

    const validationError = await newDriver.validate().catch((error) => error);
    if (validationError) return sendError(res, 400, validationError.message);

    try {
        await newDriver.save();
    } catch (error) {
        if (isDuplicatePhone(error)) return sendError(res, 409, 'A driver with this phone already exists.');
        throw error;
    }

    res.status(201).json({
        success: true,
        data: newDriver,
    });
};

//23. PATCH /api/drivers/:id-----> change some fields of a driver
export const updateDriver = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid driver id.');

    // keep only the fields that were sent
    const { name, phone, vehicle, isAvailable } = req.body || {};
    const changes = Object.fromEntries(
        Object.entries({ name, phone, vehicle, isAvailable })
            .filter(([, value]) => value !== undefined)
    );

    if (Object.keys(changes).length === 0) return sendError(res, 400, 'No fields to change.');

    const driver = await driverModel.findById(req.params.id);
    if (!driver) return sendError(res, 404, 'Driver not found');

    driver.set(changes);

    const validationError = await driver.validate().catch((error) => error);
    if (validationError) return sendError(res, 400, validationError.message);

    // a driver who still has an order cannot be marked as available
    if (driver.isModified('isAvailable') && driver.isAvailable && (await hasActiveOrder(driver._id))) {
        return sendError(res, 400, 'Driver still has an order in progress.');
    }

    try {
        await driver.save();
    } catch (error) {
        if (isDuplicatePhone(error)) return sendError(res, 409, 'A driver with this phone already exists.');
        throw error;
    }

    res.json({
        success: true,
        data: driver,
    });
};

//24. DELETE /api/drivers/:id-----> delete a driver by ID
export const deleteDriver = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid driver id.');

    const driver = await driverModel.findById(req.params.id);
    if (!driver) return sendError(res, 404, 'Driver not found');

    // a driver who still has an order cannot be deleted
    if (await hasActiveOrder(driver._id)) {
        return sendError(res, 400, 'Driver still has an order in progress.');
    }

    await driver.deleteOne();

    res.json({
        success: true,
        message: 'Driver deleted successfully',
    });
};

//25. PATCH /api/orders/:id/driver-----> give an order to a driver
export const assignOrderDriver = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid order id.');

    const { driver: driverId } = req.body || {};
    if (!mongoose.isObjectIdOrHexString(driverId)) return sendError(res, 400, 'A valid driver id is required.');

    //1. Check the order
    const order = await orderModel.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Order not found');

    if (!ACTIVE_STATUS.includes(order.status)) {
        return sendError(res, 400, `Cannot give a ${order.status} order to a driver.`);
    }

    //2. Take the driver only if still available (one step, so two orders cannot take the same driver)
    const driver = await driverModel.findOneAndUpdate(
        { _id: driverId, isAvailable: true },
        { isAvailable: false },
        { new: true }
    );
    if (!driver) {
        if (!(await driverModel.exists({ _id: driverId }))) return sendError(res, 404, 'Driver not found');
        return sendError(res, 400, 'Driver is not available.');
    }

    //3. Save the order, then free the driver it had before
    const previousDriver = order.driver;
    order.driver = driver._id;
    await order.save();

    if (previousDriver) {
        await driverModel.findByIdAndUpdate(previousDriver, { isAvailable: true });
    }

    await order.populate('driver');

    res.json({
        success: true,
        data: order,
    });
};
