// TODO: create the router. See Part 5, endpoints 6-10.
import { Router } from "express";
import { getMenuItems } from "../controllers/menuItemController.js";

const router = Router();

router.get("/", getMenuItems);

export default router;
