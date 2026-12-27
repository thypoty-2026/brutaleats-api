// Controller functions for orders. See Part 6, endpoints 11-15.
// Request input is already checked by the validators in middleware/validators.ts.
import { orderModel, type OrderStatus } from "../models/Order.ts";
import { restaurantModel } from "../models/Restaurant.ts";
import { menuItemModel } from "../models/MenuItem.ts";
import { driverModel } from "../models/Driver.ts";
import { validatedBody, validatedQuery } from "../middleware/validators.ts";
import type { ListQuery } from "../middleware/validators.ts";
import type { Request, Response } from "express";
import type { Types } from "mongoose";

type OrderQuery = ListQuery & { status?: OrderStatus };

interface OrderInput {
    customerName: string;
    customerPhone: string;
    restaurant: string;
    items: { menuItem: string; quantity: number }[];
}

// Which statuses an order can move to from its current status
const NEXT_STATUSES: Record<OrderStatus, readonly OrderStatus[]> = {
    pending: ['preparing', 'cancelled'],
    preparing: ['delivered', 'cancelled'],
    delivered: [],
    cancelled: [],
};

const sendError = (res: Response, status: number, error: string): void => {
    res.status(status).json({ success: false, error });
};

// A driver becomes available again when their order is finished or deleted
const freeDriver = async (driverId?: Types.ObjectId | null) => {
    if (driverId) {
        await driverModel.findByIdAndUpdate(driverId, { isAvailable: true });
    }
};

//11. POST /api/orders-----> place an order
export const createOrder = async (req: Request, res: Response) => {
    const { customerName, customerPhone, restaurant, items } = validatedBody<OrderInput>(req);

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
export const getOrders = async (req: Request, res: Response) => {
    // filter holds status, if it was sent
    const { sort, page, limit, ...filter } = validatedQuery<OrderQuery>(req);
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
        // Send the names with the list, so the app does not ask for each one
        orderModel
            .find(filter)
            .sort(sort)
            .skip(skip)
            .limit(limit)
            .populate('restaurant', 'name')
            .populate('driver', 'name phone'),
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
export const getOrderById = async (req: Request<{ id: string }>, res: Response) => {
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
export const updateOrderStatus = async (req: Request<{ id: string }>, res: Response) => {
    const { status } = validatedBody<{ status: OrderStatus }>(req);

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
export const deleteOrder = async (req: Request<{ id: string }>, res: Response) => {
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
