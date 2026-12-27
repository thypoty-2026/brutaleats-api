// Controller functions for restaurants. See Part 4, endpoints 1-5.
// Request input is already checked by the validators in middleware/validators.js.

//1. GET /api/restaurants-----> list all restaurants with optional filters, sorting, and pagination
import {restaurantModel} from "../models/Restaurant.js";
import { validatedBody, validatedQuery } from "../middleware/validators.js";

export const getRestaurants = async (req, res) => {
    // filter holds only the fields that were sent: category and isOpen
    const { sort, page, limit, ...filter } = validatedQuery(req);
    const skip = (page - 1) * limit;

    //1. Query the database
    const [restaurants, total] = await Promise.all([
        restaurantModel.find(filter).sort(sort).skip(skip).limit(limit),
        restaurantModel.countDocuments(filter)
    ]);

   //2. Return standard response shape
   res.json({
        success: true,
        data: restaurants,
     pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
     },
    });
};

//2. GET /api/restaurants/:id-----> get a single restaurant by ID
export const getRestaurantById = async (req, res) => {
    const restaurant = await restaurantModel.findById(req.params.id);

    if (!restaurant) {
        return res.status(404).json({
            success: false,
            error: 'Restaurant not found',
        });
    }

    res.json({
        success: true,
        data: restaurant,
    });
};

//3. POST /api/restaurants-----> create a new restaurant
export const createRestaurant = async (req, res) => {
    const newRestaurant = await restaurantModel.create(validatedBody(req));

    res.status(201).json({
        success: true,
        data: newRestaurant,
    });
};

//4. PUT /api/restaurants/:id-----> update an existing restaurant by ID
export const updateRestaurant = async (req, res) => {
    const { name, category, address, phone, isOpen } = validatedBody(req);

    const restaurant = await restaurantModel.findByIdAndUpdate(
        req.params.id,
        { name, category, address, phone, isOpen },
        { new: true, runValidators: true }
    );

    if (!restaurant) {
        return res.status(404).json({
            success: false,
            error: 'Restaurant not found',
        });
    }

    res.json({
        success: true,
        data: restaurant,
    });
};

//5. DELETE /api/restaurants/:id-----> delete a restaurant by ID
export const deleteRestaurant = async (req, res) => {
    const restaurant = await restaurantModel.findByIdAndDelete(req.params.id);

    if (!restaurant) {
        return res.status(404).json({
            success: false,
            error: 'Restaurant not found',
        });
    }

    res.json({
        success: true,
        message: 'Restaurant deleted successfully',
    });
};