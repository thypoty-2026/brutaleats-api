// Controller functions for reviews. See Part 7, endpoints 16-20.
// Request input is already checked by the validators in middleware/validators.ts.
import { reviewModel } from "../models/Review.ts";
import { restaurantModel } from "../models/Restaurant.ts";
import { validatedBody, validatedQuery } from "../middleware/validators.ts";
import type { ListQuery } from "../middleware/validators.ts";
import type { Request, Response } from "express";
import type { Types } from "mongoose";

interface ReviewInput {
    customerName: string;
    rating: number;
    comment?: string | null;
}

const sendError = (res: Response, status: number, error: string): void => {
    res.status(status).json({ success: false, error });
};

// Set the restaurant's rating to the average of its reviews (1 decimal), or 0 if it has none
const updateRestaurantRating = async (restaurantId: Types.ObjectId) => {
    const [result] = await reviewModel.aggregate([
        { $match: { restaurant: restaurantId } },
        { $group: { _id: null, average: { $avg: '$rating' } } },
    ]);
    const rating = result ? Math.round(result.average * 10) / 10 : 0;

    await restaurantModel.findByIdAndUpdate(restaurantId, { rating });
};

//16. GET /api/restaurants/:id/reviews-----> list the reviews of a restaurant with sorting and pagination
export const getReviews = async (req: Request<{ id: string }>, res: Response) => {
    const { sort, page, limit } = validatedQuery<ListQuery>(req);

    const restaurant = await restaurantModel.findById(req.params.id);
    if (!restaurant) {
        return sendError(res, 404, 'Restaurant not found');
    }

    const filter = { restaurant: restaurant._id };
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
        reviewModel.find(filter).sort(sort).skip(skip).limit(limit),
        reviewModel.countDocuments(filter),
    ]);

    res.json({
        success: true,
        data: reviews,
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

//17. POST /api/restaurants/:id/reviews-----> write a review
export const createReview = async (req: Request<{ id: string }>, res: Response) => {
    const restaurant = await restaurantModel.findById(req.params.id);
    if (!restaurant) {
        return sendError(res, 404, 'Restaurant not found');
    }

    const review = await reviewModel.create({ ...validatedBody<ReviewInput>(req), restaurant: restaurant._id });
    await updateRestaurantRating(review.restaurant);

    res.status(201).json({ success: true, data: review });
};

//18. GET /api/reviews/:id-----> get a single review by ID
export const getReviewById = async (req: Request<{ id: string }>, res: Response) => {
    const review = await reviewModel.findById(req.params.id);

    if (!review) {
        return sendError(res, 404, 'Review not found');
    }

    res.json({ success: true, data: review });
};

//19. PATCH /api/reviews/:id-----> change a review
export const updateReview = async (req: Request<{ id: string }>, res: Response) => {
    const review = await reviewModel.findById(req.params.id);
    if (!review) {
        return sendError(res, 404, 'Review not found');
    }

    // Only the fields that were sent are changed; the restaurant cannot be changed
    review.set(validatedBody<Partial<ReviewInput>>(req));

    await review.save();
    await updateRestaurantRating(review.restaurant);

    res.json({ success: true, data: review });
};

//20. DELETE /api/reviews/:id-----> delete a review
export const deleteReview = async (req: Request<{ id: string }>, res: Response) => {
    const review = await reviewModel.findByIdAndDelete(req.params.id);
    if (!review) {
        return sendError(res, 404, 'Review not found');
    }

    await updateRestaurantRating(review.restaurant);

    res.json({ success: true, message: 'Review deleted successfully' });
};
