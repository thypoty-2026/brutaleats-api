// TODO: write the controller functions. See Part 5, endpoints 6-10.
import mongoose from "mongoose";
import { menuItemModel } from "../models/MenuItem.js";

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

