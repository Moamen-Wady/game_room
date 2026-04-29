import paymentQueue from "../queues";
import { db } from "../db";
import { reservations } from "../db/schema";
import { eq } from "drizzle-orm";
import logger from "../utils/logger";
import { getIO } from "../socket"; // FIXED: Use getIO instead of importing io from server
import { logAudit } from "./audit.service";

interface PaymentJobData {
  reservationId: string;
  userId: string;
  amount: number;
  locationId: string;
}

export const processPayment = async (data: PaymentJobData) => {
  const { reservationId, userId, amount, locationId } = data;

  logger("info", `Processing payment for reservation ${reservationId}`, {
    amount,
  });

  // Simulate Payment Gateway (80% success rate)
  const isSuccess = Math.random() > 0.2;

  if (isSuccess) {
    // Update Reservation
    await db
      .update(reservations)
      .set({ status: "confirmed" })
      .where(eq(reservations.id, reservationId));

    // Log Success
    await logAudit({
      locationId,
      userId,
      actionType: "PAYMENT_SUCCESS",
      details: { reservationId, amount },
    });

    // Emit Real-time Update - FIXED: Use getIO()
    getIO().to(`location:${locationId}`).emit("reservation:update", {
      reservationId,
      status: "confirmed",
      userId,
    });

    logger("success", `Payment successful for ${reservationId}`);
    return { success: true };
  } else {
    // Update Reservation
    await db
      .update(reservations)
      .set({ status: "failed" })
      .where(eq(reservations.id, reservationId));

    // Log Failure
    await logAudit({
      locationId,
      userId,
      actionType: "PAYMENT_FAILED",
      details: JSON.stringify({
        reservationId,
        amount,
        reason: "Simulated failure",
      }),
    });

    // Emit Real-time Update
    getIO().to(`location:${locationId}`).emit("reservation:update", {
      reservationId,
      status: "failed",
      userId,
    });

    logger("warn", `Payment failed for ${reservationId}`);
    return { success: false, reason: "Simulated gateway failure" };
  }
};

export const schedulePaymentExpiration = async (
  reservationId: string,
  locationId: string,
) => {
  const delayMs = 5 * 60 * 1000; // 5 minutes

  // FIXED: Added 'type' field to match worker expectation
  await paymentQueue.add(
    "expire-reservation",
    {
      reservationId,
      locationId,
      type: "CHECK_EXPIRATION", // ← ADDED: Match worker check
    },
    { delay: delayMs },
  );

  logger("info", `Scheduled expiration for ${reservationId} in 5 minutes`);
};

export const handleExpiration = async (
  reservationId: string,
  locationId: string,
) => {
  const reservation = await db.query.reservations.findFirst({
    where: eq(reservations.id, reservationId),
  });

  if (reservation && reservation.status === "pending") {
    await db
      .update(reservations)
      .set({ status: "expired" })
      .where(eq(reservations.id, reservationId));

    await logAudit({
      locationId,
      userId: reservation.userId,
      actionType: "PAYMENT_EXPIRED",
      details: JSON.stringify({ reservationId }),
    });

    getIO().to(`location:${locationId}`).emit("reservation:update", {
      reservationId,
      status: "expired",
      userId: reservation.userId,
    });

    logger("warn", `Reservation ${reservationId} expired due to non-payment`);
  }
};
