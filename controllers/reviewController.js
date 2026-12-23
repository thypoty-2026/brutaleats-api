// Controller functions for reviews. See Part 7, endpoints 16-20.
import mongoose from "mongoose";
import { reviewModel } from "../models/Review.js";
import { restaurantModel } from "../models/Restaurant.js";

const VALID_SORT = ['rating', '-rating', 'createdAt', '-createdAt'];

const sendError = (res, status, error) => res.status(status).json({ success: false, error });

// Restaurant rating = average of all its reviews, rounded to 1 decimal place.
// A restaurant with no reviews has 0.
const updateRestaurantRating = async (restaurantId) => {
    const [result] = await reviewModel.aggregate([
        { $match: { restaurant: new mongoose.Types.ObjectId(String(restaurantId)) } },
        { $group: { _id: null, average: { $avg: '$rating' } } },
    ]);
    const rating = result ? Math.round(result.average * 10) / 10 : 0;
    await restaurantModel.findByIdAndUpdate(restaurantId, { rating });
};

//16. GET /api/restaurants/:restaurantId/reviews-----> list the reviews of one restaurant
export const getRestaurantReviews = async (req, res) => {
    const { restaurantId } = req.params;
    const { sort, page = 1, limit = 10 } = req.query;

    if (!mongoose.isValidObjectId(restaurantId)) {
        return sendError(res, 400, 'Invalid restaurant id.');
    }

    let sortOption = '-createdAt'; // default sort: newest first
    if (sort !== undefined) {
        if (!VALID_SORT.includes(sort)) {
            return sendError(res, 400, `Invalid sort option. Valid sort options are: ${VALID_SORT.join(', ')}`);
        }
        sortOption = sort;
    }

    if (!(await restaurantModel.exists({ _id: restaurantId }))) {
        return sendError(res, 404, 'Restaurant not found');
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10)); // limit between 1 and 100
    const filter = { restaurant: restaurantId };

    const [reviews, total] = await Promise.all([
        reviewModel.find(filter).sort(sortOption).skip((pageNum - 1) * limitNum).limit(limitNum),
        reviewModel.countDocuments(filter),
    ]);

    res.json({
        success: true,
        data: reviews,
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

//17. POST /api/restaurants/:restaurantId/reviews-----> write a review for a restaurant
export const createReview = async (req, res) => {
    const { restaurantId } = req.params;

    if (!mongoose.isValidObjectId(restaurantId)) {
        return sendError(res, 400, 'Invalid restaurant id.');
    }

    // the restaurant comes from the URL, not from the body
    const { customerName, rating, comment } = req.body || {};
    const newReview = new reviewModel({ restaurant: restaurantId, customerName, rating, comment });

    const validationError = await newReview.validate().catch((error) => error);
    if (validationError) {
        return sendError(res, 400, validationError.message);
    }

    if (!(await restaurantModel.exists({ _id: restaurantId }))) {
        return sendError(res, 404, 'Restaurant not found');
    }

    await newReview.save();
    await updateRestaurantRating(restaurantId);

    res.status(201).json({
        success: true,
        data: newReview,
    });
};

//18. GET /api/reviews/:id-----> get a single review by ID
export const getReviewById = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return sendError(res, 400, 'Invalid review id.');
    }

    const review = await reviewModel.findById(req.params.id);

    if (!review) {
        return sendError(res, 404, 'Review not found');
    }

    res.json({
        success: true,
        data: review,
    });
};

//19. PATCH /api/reviews/:id-----> change some fields of a review
export const updateReview = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return sendError(res, 400, 'Invalid review id.');
    }

    // keep only the fields that were sent; a review cannot move to another restaurant
    const { customerName, rating, comment } = req.body || {};
    const changes = Object.fromEntries(
        Object.entries({ customerName, rating, comment })
            .filter(([, value]) => value !== undefined)
    );

    if (Object.keys(changes).length === 0) {
        return sendError(res, 400, 'No fields to change.');
    }

    const review = await reviewModel.findById(req.params.id);

    if (!review) {
        return sendError(res, 404, 'Review not found');
    }

    review.set(changes);

    const validationError = await review.validate().catch((error) => error);
    if (validationError) {
        return sendError(res, 400, validationError.message);
    }

    await review.save();
    await updateRestaurantRating(review.restaurant);

    res.json({
        success: true,
        data: review,
    });
};

//20. DELETE /api/reviews/:id-----> delete a review by ID
export const deleteReview = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return sendError(res, 400, 'Invalid review id.');
    }

    const review = await reviewModel.findByIdAndDelete(req.params.id);

    if (!review) {
        return sendError(res, 404, 'Review not found');
    }

    await updateRestaurantRating(review.restaurant);

    res.json({
        success: true,
        message: 'Review deleted successfully',
    });
};
