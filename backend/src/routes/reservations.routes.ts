import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware";
import {
  createBooking,
  cancelBooking,
  getStationAvailability,
  getUserReservations,
  confirmPayment,
} from "../controllers/reservation.controller";

const router = Router();

router.get("/availability", getStationAvailability);

router.use(requireAuth);

router.get("/my", getUserReservations);
router.post("/", createBooking);
router.post("/:id/cancel", cancelBooking);
router.delete("/:id", requireRole("admin", "moderator"), cancelBooking);
router.post("/:id/confirm-payment", confirmPayment);

export default router;
