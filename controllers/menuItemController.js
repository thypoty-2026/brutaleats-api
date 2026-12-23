// TODO: write the controller functions. See Part 5, endpoints 6-10.
import mongoose from "mongoose";
import { menuItemModel } from "../models/MenuItem.js";
import { restaurantModel } from "../models/Restaurant.js";

const VALID_SORT = ['name', '-name', 'price', '-price', 'createdAt', '-createdAt'];

//6. GET /api/menu-items-----> list menu items with optional filters, sorting, and pagination
export const getMenuItems = async (req, res) => {
    const { restaurant, isAvailable, sort, page = 1, limit = 10 } = req.query;
    const filter = {};

    //1. Validate & apply filters
    if (restaurant !== undefined) {
        if (!mongoose.isValidObjectId(restaurant)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid restaurant id.',
            });
        }
        filter.restaurant = restaurant;
    }

    if (isAvailable !== undefined) {
        if (isAvailable !== 'true' && isAvailable !== 'false') {
            return res.status(400).json({
                success: false,
                error: 'isAvailable must be either "true" or "false".',
            });
        }
        filter.isAvailable = isAvailable === 'true';
    }

    //2. Validate sorting
    let sortOption = '-createdAt'; // default sort: newest first
    if (sort !== undefined) {
        if (!VALID_SORT.includes(sort)) {
            return res.status(400).json({
                success: false,
                error: `Invalid sort option. Valid sort options are: ${VALID_SORT.join(', ')}`,
            });
        }
        sortOption = sort;
    }

    //3. Set up pagination options
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10)); // limit between 1 and 100
    const skip = (pageNum - 1) * limitNum;

    //4. Query the database
    const [menuItems, total] = await Promise.all([
        menuItemModel.find(filter).sort(sortOption).skip(skip).limit(limitNum),
        menuItemModel.countDocuments(filter),
    ]);

    //5. Return standard response shape
    res.json({
        success: true,
        data: menuItems,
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

//7. GET /api/menu-items/:id-----> get a single menu item with its restaurant
export const getMenuItemById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            error: 'Invalid menu item id.',
        });
    }

    const menuItem = await menuItemModel.findById(req.params.id).populate('restaurant');

    if (!menuItem) {
        return res.status(404).json({
            success: false,
            error: 'Menu item not found',
        });
    }

    res.json({
        success: true,
        data: menuItem,
    });
};

//8. POST /api/menu-items-----> create a new menu item
export const createMenuItem = async (req, res) => {
    const { name, description, price, restaurant, isAvailable } = req.body || {};
    const newMenuItem = new menuItemModel({ name, description, price, restaurant, isAvailable });

    const validationError = await newMenuItem.validate().catch((error) => error);
    if (validationError) {
        return res.status(400).json({
            success: false,
            error: validationError.message,
        });
    }

    if (!(await restaurantModel.exists({ _id: newMenuItem.restaurant }))) {
        return res.status(404).json({
            success: false,
            error: 'Restaurant not found',
        });
    }

    await newMenuItem.save();

    res.status(201).json({
        success: true,
        data: newMenuItem,
    });
};

//9. PATCH /api/menu-items/:id-----> change some fields of a menu item
export const updateMenuItem = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            error: 'Invalid menu item id.',
        });
    }

    // keep only the fields that were sent
    const { name, description, price, restaurant, isAvailable } = req.body || {};
    const changes = Object.fromEntries(
        Object.entries({ name, description, price, restaurant, isAvailable })
            .filter(([, value]) => value !== undefined)
    );

    if (Object.keys(changes).length === 0) {
        return res.status(400).json({
            success: false,
            error: 'No fields to change.',
        });
    }

    const menuItem = await menuItemModel.findById(req.params.id);

    if (!menuItem) {
        return res.status(404).json({
            success: false,
            error: 'Menu item not found',
        });
    }

    menuItem.set(changes);

    const validationError = await menuItem.validate().catch((error) => error);
    if (validationError) {
        return res.status(400).json({
            success: false,
            error: validationError.message,
        });
    }

    if (menuItem.isModified('restaurant') && !(await restaurantModel.exists({ _id: menuItem.restaurant }))) {
        return res.status(404).json({
            success: false,
            error: 'Restaurant not found',
        });
    }

    await menuItem.save();

    res.json({
        success: true,
        data: menuItem,
    });
};

//10. DELETE /api/menu-items/:id-----> delete a menu item by ID
export const deleteMenuItem = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
            success: false,
            error: 'Invalid menu item id.',
        });
    }

    const menuItem = await menuItemModel.findByIdAndDelete(req.params.id);

    if (!menuItem) {
        return res.status(404).json({
            success: false,
            error: 'Menu item not found',
        });
    }

    res.json({
        success: true,
        message: 'Menu item deleted successfully',
    });
};
