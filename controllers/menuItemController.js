// Controller functions for menu items. See Part 5, endpoints 6-10.
// Request input is already checked by the validators in middleware/validators.js.
import { menuItemModel } from "../models/MenuItem.js";
import { restaurantModel } from "../models/Restaurant.js";
import { validatedBody, validatedQuery } from "../middleware/validators.js";

const sendError = (res, status, error) => res.status(status).json({ success: false, error });

//6. GET /api/menu-items-----> list menu items with optional filters, sorting, and pagination
export const getMenuItems = async (req, res) => {
    // filter holds only the fields that were sent: restaurant and isAvailable
    const { sort, page, limit, ...filter } = validatedQuery(req);
    const skip = (page - 1) * limit;

    //1. Query the database
    const [menuItems, total] = await Promise.all([
        menuItemModel.find(filter).sort(sort).skip(skip).limit(limit),
        menuItemModel.countDocuments(filter),
    ]);

    //2. Return standard response shape
    res.json({
        success: true,
        data: menuItems,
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

//7. GET /api/menu-items/:id-----> get a single menu item by ID
export const getMenuItemById = async (req, res) => {
    const menuItem = await menuItemModel.findById(req.params.id).populate('restaurant', 'name');

    if (!menuItem) {
        return sendError(res, 404, 'Menu item not found');
    }

    res.json({ success: true, data: menuItem });
};

//8. POST /api/menu-items-----> create a new menu item
export const createMenuItem = async (req, res) => {
    const data = validatedBody(req);

    if (!(await restaurantModel.findById(data.restaurant))) {
        return sendError(res, 404, 'Restaurant not found');
    }

    const menuItem = await menuItemModel.create(data);

    res.status(201).json({ success: true, data: menuItem });
};

//9. PATCH /api/menu-items/:id-----> change a menu item
export const updateMenuItem = async (req, res) => {
    const menuItem = await menuItemModel.findById(req.params.id);
    if (!menuItem) {
        return sendError(res, 404, 'Menu item not found');
    }

    // Only the fields that were sent are changed; the restaurant cannot be changed
    menuItem.set(validatedBody(req));
    await menuItem.save();

    res.json({ success: true, data: menuItem });
};

//10. DELETE /api/menu-items/:id-----> delete a menu item
export const deleteMenuItem = async (req, res) => {
    const menuItem = await menuItemModel.findByIdAndDelete(req.params.id);
    if (!menuItem) {
        return sendError(res, 404, 'Menu item not found');
    }

    res.json({ success: true, message: 'Menu item deleted successfully' });
};
