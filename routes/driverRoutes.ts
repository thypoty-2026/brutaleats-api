// Router for drivers. See Part 8, endpoints 21-25.
// Mounted on /api, because the paths start with both /drivers and /orders.
import { Router } from "express";
import {
    getDrivers,
    createDriver,
    updateDriver,
    deleteDriver,
    assignDriver,
} from "../controllers/driverController.ts";
import {
    validateGetDrivers,
    validateDriverId,
    validateCreateDriver,
    validateUpdateDriver,
    validateAssignDriver,
} from "../middleware/validators.ts";

const router = Router();

router.get("/drivers", validateGetDrivers, getDrivers);
router.post("/drivers", validateCreateDriver, createDriver);
router.patch("/drivers/:id", validateUpdateDriver, updateDriver);
router.delete("/drivers/:id", validateDriverId, deleteDriver);
router.patch("/orders/:id/driver", validateAssignDriver, assignDriver);

export default router;
