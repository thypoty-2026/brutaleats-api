// TODO: write the controller functions. See Part 6, endpoints 11-15.

import mongoose from "mongoose";
import { orderModel } from "../models/Order.js";
import { restaurantModel } from "../models/Restaurant.js";
import { menuItemModel } from "../models/MenuItem.js";
import { driverModel } from "../models/Driver.js";

const sendError = (res, status, error) => res.status(status).json({ success: false, error });

//11. POST /api/orders-----> place a new order
export const createOrder = async (req, res) => {
    const { customerName, customerPhone, restaurant, items } = req.body || {};

    //1. Check the input
    if (!mongoose.isObjectIdOrHexString(restaurant)) {
        return sendError(res, 400, 'A valid restaurant id is required.');
    }

    const itemsAreValid = Array.isArray(items) && items.length > 0 && items.every((item) =>
        mongoose.isObjectIdOrHexString(item?.menuItem) && Number.isInteger(item.quantity) && item.quantity >= 1
    );
    if (!itemsAreValid) {
        return sendError(res, 400, 'items must be a list of { menuItem, quantity } with a whole quantity of 1 or more.');
    }

    //2. Check the restaurant
    const foundRestaurant = await restaurantModel.findById(restaurant);
    if (!foundRestaurant) return sendError(res, 404, 'Restaurant not found');
    if (!foundRestaurant.isOpen) return sendError(res, 400, 'Restaurant is closed.');

    //3. Take the name and price from the menu, not from the request
    const menuItems = await menuItemModel.find({ _id: { $in: items.map((item) => item.menuItem) } });
    const menuById = new Map(menuItems.map((menuItem) => [menuItem.id, menuItem]));
    const orderItems = [];

    for (const { menuItem: id, quantity } of items) {
        const menuItem = menuById.get(String(id).toLowerCase());
        if (!menuItem) return sendError(res, 404, `Menu item not found: ${id}`);
        if (String(menuItem.restaurant) !== foundRestaurant.id) {
            return sendError(res, 400, `${menuItem.name} is not from this restaurant.`);
        }
        if (!menuItem.isAvailable) return sendError(res, 400, `${menuItem.name} is not available.`);
        orderItems.push({ menuItem: menuItem._id, name: menuItem.name, price: menuItem.price, quantity });
    }

    const sum = orderItems.reduce((value, item) => value + item.price * item.quantity, 0);
    const total = Math.round(sum * 100) / 100; // keep 2 decimals

    //4. Save the order
    const order = new orderModel({ customerName, customerPhone, restaurant, items: orderItems, total });
    const validationError = await order.validate().catch((error) => error);
    if (validationError) return sendError(res, 400, validationError.message);

    await order.save();

    res.status(201).json({
        success: true,
        data: order,
    });
};

const VALID_STATUS = ['pending', 'preparing', 'delivered', 'cancelled'];
const VALID_SORT = ['total', '-total', 'createdAt', '-createdAt'];

//12. GET /api/orders-----> list orders with optional filters, sorting, and pagination
export const getOrders = async (req, res) => {
    const { status, restaurant, sort = '-createdAt', page = 1, limit = 10 } = req.query; // default: newest first
    const filter = {};

    //1. Validate & apply filters
    if (status !== undefined) {
        if (!VALID_STATUS.includes(status)) {
            return sendError(res, 400, `Invalid status. Valid statuses are: ${VALID_STATUS.join(', ')}`);
        }
        filter.status = status;
    }

    if (restaurant !== undefined) {
        if (!mongoose.isObjectIdOrHexString(restaurant)) return sendError(res, 400, 'Invalid restaurant id.');
        filter.restaurant = restaurant;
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
    const [orders, total] = await Promise.all([
        orderModel.find(filter).sort(sort).skip(skip).limit(limitNum),
        orderModel.countDocuments(filter),
    ]);

    //5. Return standard response shape
    res.json({
        success: true,
        data: orders,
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

//13. GET /api/orders/:id-----> get a single order by ID
export const getOrderById = async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return sendError(res, 400, 'Invalid order id.');

    const order = await orderModel.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Order not found');

    res.json({
        success: true,
        data: order,
    });
};

// the statuses an order can move to from its current status
const NEXT_STATUS = {
    pending: ['preparing', 'cancelled'],
    preparing: ['delivered', 'cancelled'],
    delivered: [],
    cancelled: [],
};

//14. PATCH /api/orders/:id/status-----> change the status of an order
export const updateOrderStatus = async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return sendError(res, 400, 'Invalid order id.');

    const { status } = req.body || {};
    if (!VALID_STATUS.includes(status)) {
        return sendError(res, 400, `status must be one of: ${VALID_STATUS.join(', ')}`);
    }

    const order = await orderModel.findById(req.params.id);
    if (!order) return sendError(res, 404, 'Order not found');

    if (!NEXT_STATUS[order.status].includes(status)) {
        return sendError(res, 400, `Cannot change the status from ${order.status} to ${status}.`);
    }

    order.status = status;
    await order.save();

    // a finished order frees its driver
    if (order.driver && (status === 'delivered' || status === 'cancelled')) {
        await driverModel.findByIdAndUpdate(order.driver, { isAvailable: true });
    }

    res.json({
        success: true,
        data: order,
    });
};

//15. DELETE /api/orders/:id-----> delete an order by ID
export const deleteOrder = async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) return sendError(res, 400, 'Invalid order id.');

    const order = await orderModel.findByIdAndDelete(req.params.id);
    if (!order) return sendError(res, 404, 'Order not found');

    // an order that was still in progress frees its driver
    if (order.driver && ['pending', 'preparing'].includes(order.status)) {
        await driverModel.findByIdAndUpdate(order.driver, { isAvailable: true });
    }

    res.status(204).end(); // 204 means success with no body
};
