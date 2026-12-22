// TODO: write the controller functions. See Part 4, endpoints 1-5.
import restaurant from "../models/Restaurant.js";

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