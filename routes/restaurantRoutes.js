import {Router} from "express";
import {
    getRestaurants,
    getRestaurantById,
    createRestaurant,
    updateRestaurant,
    deleteRestaurant,
} from "../controllers/restaurantController.js";
import {
    validateGetRestaurants,
    validateRestaurantId,
    validateCreateRestaurant,
    validateUpdateRestaurant,
} from "../middleware/validators.js";

const router = Router();

router.get("/", validateGetRestaurants, getRestaurants);
router.get("/:id", validateRestaurantId, getRestaurantById);
router.post("/", validateCreateRestaurant, createRestaurant);
router.put("/:id", validateUpdateRestaurant, updateRestaurant);
router.delete("/:id", validateRestaurantId, deleteRestaurant);

export default router;