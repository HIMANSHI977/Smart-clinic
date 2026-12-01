import express from "express";
import { getClinicAnalytics } from "../controllers/analyticsController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, authorize("admin"), getClinicAnalytics);

export default router;