import {Router} from "express";
import {
    getRestaurants,
    getRestaurantById,
    createRestaurant,
    updateRestaurant,
    deleteRestaurant,
} from "../controllers/restaurantController.ts";
import {
    validateGetRestaurants,
    validateRestaurantId,
    validateCreateRestaurant,
    validateUpdateRestaurant,
} from "../middleware/validators.ts";

const router = Router();

router.get("/", validateGetRestaurants, getRestaurants);
router.get("/:id", validateRestaurantId, getRestaurantById);
router.post("/", validateCreateRestaurant, createRestaurant);
router.put("/:id", validateUpdateRestaurant, updateRestaurant);
router.delete("/:id", validateRestaurantId, deleteRestaurant);

export default router;