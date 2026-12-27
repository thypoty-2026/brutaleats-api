// Router for drivers. See Part 8, endpoints 21-25.
// Mounted on /api, because the paths start with both /drivers and /orders.
import { Router } from "express";
import {
    getDrivers,
    createDriver,
} from "../controllers/driverController.ts";
import {
    validateGetDrivers,
    validateCreateDriver,
} from "../middleware/validators.ts";

const router = Router();

router.get("/drivers", validateGetDrivers, getDrivers);
router.post("/drivers", validateCreateDriver, createDriver);

export default router;
