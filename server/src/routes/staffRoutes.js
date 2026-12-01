import express from "express";
import {
  createReceptionist,
  getReceptionists,
  setReceptionistStatus,
  updateReceptionist
} from "../controllers/staffController.js";
import { authorize, protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("admin"));
router.route("/receptionists")
  .get(getReceptionists)
  .post(createReceptionist);
router.patch("/receptionists/:id/status", setReceptionistStatus);
router.put("/receptionists/:id", updateReceptionist);

export default router;