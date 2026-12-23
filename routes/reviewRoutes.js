// Router for reviews. See Part 7, endpoints 16-20.
// Mounted on /api, because the paths start with both /restaurants and /reviews.
import { Router } from "express";
import {
    getRestaurantReviews,
    createReview,
    getReviewById,
    updateReview,
    deleteReview,
} from "../controllers/reviewController.js";

const router = Router();

router.get("/restaurants/:restaurantId/reviews", getRestaurantReviews);
router.post("/restaurants/:restaurantId/reviews", createReview);
router.get("/reviews/:id", getReviewById);
router.patch("/reviews/:id", updateReview);
router.delete("/reviews/:id", deleteReview);

export default router;
