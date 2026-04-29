import { Worker } from "bullmq";
import redis from "../config/redis";
import logger from "../utils/logger";
import db from "../db";
import { reservations } from "../db/schema";
import { eq } from "drizzle-orm";
import { emitStatusUpdate } from "../socket";
import { logAudit } from "../services/audit.service";

export const paymentWorker = new Worker(
  "payment-processing",
  async (job) => {
    const { reservationId, type, locationId: providedLocationId } = job.data;

    // FIXED: Check job name OR type for flexibility
    if (job.name === "expire-reservation" || type === "CHECK_EXPIRATION") {
      const reservation = await db.query.reservations.findFirst({
        where: eq(reservations.id, reservationId),
        with: {
          station: {
            with: {
              category: true,
            },
          },
        },
      });

      if (!reservation) {
        logger(
          "warn",
          `Reservation ${reservationId} not found for expiration check`,
        );
        return;
      }

      if (reservation.status === "pending") {
        // FIXED: Get locationId from joined tables if not provided
        const locationId =
          providedLocationId || reservation.station?.category?.locationId;

        // Mark as expired
        await db
          .update(reservations)
          .set({ status: "expired" })
          .where(eq(reservations.id, reservationId));

        logger("warn", `Reservation ${reservationId} expired due to timeout.`);

        // Log Audit - FIXED: Use actual locationId
        await logAudit({
          locationId,
          userId: reservation.userId,
          actionType: "PAYMENT_EXPIRED",
          details: { reservationId },
        });

        // Emit Real-time update - FIXED: Use emitStatusUpdate with both IDs
        if (locationId) {
          emitStatusUpdate(reservation.stationId, locationId, {
            reservationId,
            status: "expired",
            slot: { start: reservation.startTime, end: reservation.endTime },
          });
        }
      }
    }
  },
  {
    connection: redis,
    concurrency: 5,
  },
);

paymentWorker.on("completed", (job) => {
  logger("info", `Job ${job.id} completed`);
});

paymentWorker.on("failed", (job, err) => {
  logger("error", `Job ${job?.id} failed: ${err.message}`);
});

export default paymentWorker;
