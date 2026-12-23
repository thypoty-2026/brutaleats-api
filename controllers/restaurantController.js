// TODO: write the controller functions. See Part 4, endpoints 1-5.

//1. GET /api/restaurants-----> list all restaurants with optional filters, sorting, and pagination
import mongoose from "mongoose";
import {restaurantModel} from "../models/Restaurant.js";

const VALID_CATEGORIES = ['khmer', 'chinese', 'fast-food', 'drinks', 'other'];
const VALID_SORT = ['name', '-name', 'rating', '-rating', 'createdAt', '-createdAt'];

export const getRestaurants = async (req, res) => {
    const { category, isOpen, sort, page = 1, limit = 10 } = req.query;
    const filter = {};

    //1. Validate & apply filters
    if (category !== undefined) {
        if (!VALID_CATEGORIES.includes(category)) {
            return res.status(400).json({ 
                success: false,
                error: `Invalid category. Valid categories are: ${VALID_CATEGORIES.join(', ')}` 
            });
        }
        filter.category = category;
    }

    if (isOpen !== undefined) {
        if (isOpen !== 'true' && isOpen !== 'false') {
            return res.status(400).json({ 
                success: false,
                error: 'isOpen must be either "true" or "false".'
            });
        }
        filter.isOpen = isOpen === 'true';
    }
    //2. Validate sorting
    let sortOption = '-createdAt'; // default sort: newest first
    if (sort !== undefined) {
        if (!VALID_SORT.includes(sort)) {
            return res.status(400).json({ 
                success: false,
                error: `Invalid sort option. Valid sort options are: ${VALID_SORT.join(', ')}` 
            });
        }
        sortOption = sort;
    }

    //3. Set up pagination options
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10)); // limit between 1 and 100
    const skip = (pageNum - 1) * limitNum;

    //4. Query the database
    const [restaurants, total] = await Promise.all([
        restaurantModel.find(filter).sort(sortOption).skip(skip).limit(limitNum),
        restaurantModel.countDocuments(filter)
    ]);

    //5. Return standard response shape
    res.json({
        success: true,
        data: restaurants,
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

const sendError = (res, status, error) => res.status(status).json({ success: false, error });

//2. GET /api/restaurants/:id-----> get a single restaurant by ID
export const getRestaurantById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return sendError(res, 400, 'Invalid restaurant id.');
    }

    const restaurant = await restaurantModel.findById(req.params.id);

    if (!restaurant) {
        return sendError(res, 404, 'Restaurant not found');
    }

    res.json({
        success: true,
        data: restaurant,
    });
};

//3. POST /api/restaurants-----> create a new restaurant
export const createRestaurant = async (req, res) => {
    // rating is not taken from the body: it always starts at 0
    const { name, category, address, phone, isOpen } = req.body || {};
    const newRestaurant = new restaurantModel({ name, category, address, phone, isOpen });

    const validationError = await newRestaurant.validate().catch((error) => error);
    if (validationError) {
        return sendError(res, 400, validationError.message);
    }

    await newRestaurant.save();

    res.status(201).json({
        success: true,
        data: newRestaurant,
    });
};

//4. PUT /api/restaurants/:id-----> replace an existing restaurant by ID
export const updateRestaurant = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return sendError(res, 400, 'Invalid restaurant id.');
    }

    const restaurant = await restaurantModel.findById(req.params.id);

    if (!restaurant) {
        return sendError(res, 404, 'Restaurant not found');
    }

    // PUT replaces every field the client owns: a missing required field is an error,
    // a missing optional field goes back to its default. rating is kept.
    const { name, category, address, phone, isOpen = true } = req.body || {};
    restaurant.set({ name, category, address, phone, isOpen });

    const validationError = await restaurant.validate().catch((error) => error);
    if (validationError) {
        return sendError(res, 400, validationError.message);
    }

    await restaurant.save();

    res.json({
        success: true,
        data: restaurant,
    });
};

//5. DELETE /api/restaurants/:id-----> delete a restaurant by ID
export const deleteRestaurant = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return sendError(res, 400, 'Invalid restaurant id.');
    }

    const restaurant = await restaurantModel.findByIdAndDelete(req.params.id);

    if (!restaurant) {
        return sendError(res, 404, 'Restaurant not found');
    }

    res.json({
        success: true,
        message: 'Restaurant deleted successfully',
    });
};
