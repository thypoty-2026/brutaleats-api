// TODO: create the router. See Part 6, endpoints 11-15.
import { Router } from "express";
import { createOrder, getOrders, getOrderById, updateOrderStatus, deleteOrder } from "../controllers/orderController.js";

const router = Router();

router.get("/", getOrders);
router.get("/:id", getOrderById);
router.post("/", createOrder);
router.patch("/:id/status", updateOrderStatus);
router.delete("/:id", deleteOrder);

export default router;
