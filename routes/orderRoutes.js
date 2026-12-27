// Router for orders. See Part 6, endpoints 11-15.
// Mounted on /api/orders. Endpoint 25 (give an order to a driver) belongs to driverRoutes.js.
import { Router } from "express";
import {
    getOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    deleteOrder,
} from "../controllers/orderController.js";
import {
    validateGetOrders,
    validateOrderId,
    validateCreateOrder,
    validateUpdateOrderStatus,
} from "../middleware/validators.js";

const router = Router();

router.get("/", validateGetOrders, getOrders);
router.get("/:id", validateOrderId, getOrderById);
router.post("/", validateCreateOrder, createOrder);
router.patch("/:id/status", validateUpdateOrderStatus, updateOrderStatus);
router.delete("/:id", validateOrderId, deleteOrder);

export default router;
