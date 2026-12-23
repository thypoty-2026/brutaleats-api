// Router for drivers. See Part 8, endpoints 21-25.
// Mounted on /api, because the paths start with both /drivers and /orders.
import { Router } from "express";
import {
    getDrivers,
    createDriver,
    updateDriver,
    deleteDriver,
    assignOrderDriver,
} from "../controllers/driverController.js";

const router = Router();

router.get("/drivers", getDrivers);
router.post("/drivers", createDriver);
router.patch("/drivers/:id", updateDriver);
router.delete("/drivers/:id", deleteDriver);
router.patch("/orders/:id/driver", assignOrderDriver);

export default router;
