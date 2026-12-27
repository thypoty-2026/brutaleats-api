// Controller functions for restaurants. See Part 4, endpoints 1-5.
// Request input is already checked by the validators in middleware/validators.ts.

//1. GET /api/restaurants-----> list all restaurants with optional filters, sorting, and pagination
import {restaurantModel} from "../models/Restaurant.ts";
import { validatedBody, validatedQuery } from "../middleware/validators.ts";
import type { ListQuery } from "../middleware/validators.ts";
import type { Request, Response } from "express";

type Category = 'khmer' | 'chinese' | 'fast-food' | 'drinks' | 'other';
type RestaurantQuery = ListQuery & { search?: string; category?: Category; isOpen?: boolean };

interface RestaurantInput {
    name: string;
    category: Category;
    address: string;
    phone?: string | null;
    isOpen?: boolean;
}

const sendError = (res: Response, status: number, error: string): void => {
    res.status(status).json({ success: false, error });
};

// Treat characters such as ( or * in the search text as plain text, not as regex syntax
const escapeRegex = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getRestaurants = async (req: Request, res: Response) => {
    // fields holds only the filters that were sent: category and isOpen
    const { sort, page, limit, search, ...fields } = validatedQuery<RestaurantQuery>(req);
    const skip = (page - 1) * limit;

    // search matches any part of the name, ignoring upper and lower case
    const filter = search
        ? { ...fields, name: { $regex: escapeRegex(search), $options: 'i' } }
        : fields;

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
export const getRestaurantById = async (req: Request<{ id: string }>, res: Response) => {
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
export const createRestaurant = async (req: Request, res: Response) => {
    const newRestaurant = await restaurantModel.create(validatedBody<RestaurantInput>(req));

    res.status(201).json({
        success: true,
        data: newRestaurant,
    });
};

//4. PUT /api/restaurants/:id-----> update an existing restaurant by ID
export const updateRestaurant = async (req: Request<{ id: string }>, res: Response) => {
    const { name, category, address, phone, isOpen } = validatedBody<RestaurantInput>(req);

    const restaurant = await restaurantModel.findByIdAndUpdate(
        req.params.id,
        { name, category, address, phone, isOpen },
        { new: true, runValidators: true }
    );

    if (!restaurant) {
        return sendError(res, 404, 'Restaurant not found');
    }

    res.json({
        success: true,
        data: restaurant,
    });
};

//5. DELETE /api/restaurants/:id-----> delete a restaurant by ID
export const deleteRestaurant = async (req: Request<{ id: string }>, res: Response) => {
    const restaurant = await restaurantModel.findByIdAndDelete(req.params.id);

    if (!restaurant) {
        return sendError(res, 404, 'Restaurant not found');
    }

    res.json({
        success: true,
        message: 'Restaurant deleted successfully',
    });
};