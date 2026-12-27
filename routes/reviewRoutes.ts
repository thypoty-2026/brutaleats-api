// Router for reviews. See Part 7, endpoints 16-20.
// Mounted on /api, because the paths start with both /restaurants and /reviews.
import { Router } from "express";
import {
    getReviews,
    getReviewById,
    createReview,
    updateReview,
    deleteReview,
} from "../controllers/reviewController.ts";
import {
    validateGetReviews,
    validateReviewId,
    validateCreateReview,
    validateUpdateReview,
} from "../middleware/validators.ts";

const router = Router();

router.get("/restaurants/:id/reviews", validateGetReviews, getReviews);
router.post("/restaurants/:id/reviews", validateCreateReview, createReview);
router.get("/reviews/:id", validateReviewId, getReviewById);
router.patch("/reviews/:id", validateUpdateReview, updateReview);
router.delete("/reviews/:id", validateReviewId, deleteReview);

export default router;
