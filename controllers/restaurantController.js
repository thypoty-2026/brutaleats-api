// TODO: write the controller functions. See Part 4, endpoints 1-5.

//1. GET /api/restaurants-----> list all restaurants with optional filters, sorting, and pagination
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
        restaurant.find(filter).sort(sortOption).skip(skip).limit(limitNum),
        restaurant.countDocuments(filter)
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
     },
    });
};

//2. GET /api/restaurants/:id-----> get a single restaurant by ID
export const getRestaurantById = async (req, res) => {
    const restaurant = await restaurant.findById(req.params.id);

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
    const { name, category, address, phone, isOpen } = req.body || {};

    const newRestaurant = await restaurantModel.create({
        name,
        category,
        address,
        phone,
        isOpen,
    });

    res.status(201).json({
        success: true,
        data: newRestaurant,
    });
};

//4. PUT /api/restaurants/:id-----> update an existing restaurant by ID
export const updateRestaurant = async (req, res) => {
    const { name, category, address, phone, isOpen } = req.body || {};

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