// Controller functions for orders. See Part 6, endpoints 11-15.
// Request input is already checked by the validators in middleware/validators.js.
import { orderModel } from "../models/Order.js";
import { restaurantModel } from "../models/Restaurant.js";
import { menuItemModel } from "../models/MenuItem.js";
import { driverModel } from "../models/Driver.js";
import { validatedBody, validatedQuery } from "../middleware/validators.js";

// Which statuses an order can move to from its current status
const NEXT_STATUSES = {
    pending: ['preparing', 'cancelled'],
    preparing: ['delivered', 'cancelled'],
    delivered: [],
    cancelled: [],
};

const sendError = (res, status, error) => res.status(status).json({ success: false, error });

// A driver becomes available again when their order is finished or deleted
const freeDriver = async (driverId) => {
    if (driverId) {
        await driverModel.findByIdAndUpdate(driverId, { isAvailable: true });
    }
};

//11. POST /api/orders-----> place an order
export const createOrder = async (req, res) => {
    const { customerName, customerPhone, restaurant, items } = validatedBody(req);

    const foundRestaurant = await restaurantModel.findById(restaurant);
    if (!foundRestaurant) {
        return sendError(res, 404, 'Restaurant not found');
    }
    if (!foundRestaurant.isOpen) {
        return sendError(res, 400, 'Restaurant is closed.');
    }

    // Copy name and price from the menu, so later menu changes do not change old orders
    const orderItems = [];
    let total = 0;
    for (const { menuItem, quantity } of items) {
        const found = await menuItemModel.findById(menuItem);
        if (!found) {
            return sendError(res, 404, 'Menu item not found');
        }
        if (String(found.restaurant) !== String(foundRestaurant._id)) {
            return sendError(res, 400, `${found.name} is not on this restaurant's menu.`);
        }
        if (!found.isAvailable) {
            return sendError(res, 400, `${found.name} is not available.`);
        }
        orderItems.push({ menuItem, name: found.name, price: found.price, quantity });
        total += found.price * quantity;
    }

    // total and status are set by the server, never taken from the client
    const order = await orderModel.create({
        customerName,
        customerPhone,
        restaurant,
        items: orderItems,
        total: Math.round(total * 100) / 100,
    });

    res.status(201).json({ success: true, data: order });
};

//12. GET /api/orders-----> list orders with optional status filter, sorting, and pagination
export const getOrders = async (req, res) => {
    // filter holds status, if it was sent
    const { sort, page, limit, ...filter } = validatedQuery(req);
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
        orderModel.find(filter).sort(sort).skip(skip).limit(limit),
        orderModel.countDocuments(filter),
    ]);

    res.json({
        success: true,
        data: orders,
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

//13. GET /api/orders/:id-----> get a single order by ID
export const getOrderById = async (req, res) => {
    const order = await orderModel
        .findById(req.params.id)
        .populate('restaurant', 'name')
        .populate('driver', 'name phone');

    if (!order) {
        return sendError(res, 404, 'Order not found');
    }

    res.json({ success: true, data: order });
};

//14. PATCH /api/orders/:id/status-----> change the order status
export const updateOrderStatus = async (req, res) => {
    const { status } = validatedBody(req);

    const order = await orderModel.findById(req.params.id);
    if (!order) {
        return sendError(res, 404, 'Order not found');
    }
    if (!NEXT_STATUSES[order.status].includes(status)) {
        return sendError(res, 400, `Cannot change status from ${order.status} to ${status}.`);
    }

    order.status = status;
    await order.save();

    if (status === 'delivered' || status === 'cancelled') {
        await freeDriver(order.driver);
    }

    res.json({ success: true, data: order });
};

//15. DELETE /api/orders/:id-----> delete an order
export const deleteOrder = async (req, res) => {
    const order = await orderModel.findByIdAndDelete(req.params.id);
    if (!order) {
        return sendError(res, 404, 'Order not found');
    }

    // A finished order has already freed its driver, who may be on another order now
    if (NEXT_STATUSES[order.status].length > 0) {
        await freeDriver(order.driver);
    }

    res.status(204).end();
};
