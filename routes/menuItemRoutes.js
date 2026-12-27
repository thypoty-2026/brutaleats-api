// Router for menu items. See Part 5, endpoints 6-10.
// Mounted on /api/menu-items.
import { Router } from "express";
import {
    getMenuItems,
    getMenuItemById,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
} from "../controllers/menuItemController.js";
import {
    validateGetMenuItems,
    validateMenuItemId,
    validateCreateMenuItem,
    validateUpdateMenuItem,
} from "../middleware/validators.js";

const router = Router();

router.get("/", validateGetMenuItems, getMenuItems);
router.get("/:id", validateMenuItemId, getMenuItemById);
router.post("/", validateCreateMenuItem, createMenuItem);
router.patch("/:id", validateUpdateMenuItem, updateMenuItem);
router.delete("/:id", validateMenuItemId, deleteMenuItem);

export default router;
