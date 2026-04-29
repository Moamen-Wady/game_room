import { db } from "../db";
import { reservations, stations } from "../db/schema";
import { eq, and, sql, lt, gt, gte, lte, asc } from "drizzle-orm";
import logger from "../utils/logger";
import { schedulePaymentExpiration } from "./payment.service";
import { v4 as uuidv4 } from "uuid";
import { acquireLock, releaseLock } from "../utils/lock";
import { getIO } from "../socket";
import { logAudit } from "./audit.service";
import { AppError } from "../middleware/error.middleware";

const LOCK_TIMEOUT = 3000; // 3 seconds

/**
 * Creates a new reservation with distributed locking and proper payment flow.
 *
 * @param userId - Clerk user ID
 * @param stationId - UUID of the station to book
 * @param startTime - Start time of reservation (Date object)
 * @param endTime - End time of reservation (Date object)
 * @param isAdminBooking - If true, bypasses payment and confirms immediately
 * @returns Reservation confirmation object
 */
export const createReservation = async (
  userId: string,
  stationId: string,
  startTime: Date,
  endTime: Date,
  isAdminBooking: boolean = false,
) => {
  const lockKey = `lock:station:${stationId}:${startTime.toISOString()}`;
  const lockValue = `${userId}:${uuidv4()}`; // Unique value for safe release

  // Acquire Distributed Lock
  const acquired = await acquireLock(lockKey, lockValue, LOCK_TIMEOUT);
  if (!acquired) {
    throw new AppError(
      "Slot is currently being booked by another user. Please try again.",
      409,
    );
  }

  try {
    // Robust overlap check: new_start < existing_end AND new_end > existing_start
    // Only check against confirmed/pending reservations (active bookings)
    const existing = await db.query.reservations.findFirst({
      where: and(
        eq(reservations.stationId, stationId),
        eq(reservations.status, sql`ANY(${["confirmed", "pending"]})`),
        lt(reservations.startTime, endTime),
        gt(reservations.endTime, startTime),
      ),
    });

    if (existing) {
      throw new AppError("Time slot is no longer available.", 409);
    }

    // Calculate Price
    const stationData = await db.query.stations.findFirst({
      where: eq(stations.id, stationId),
      with: { category: true },
    });

    if (!stationData) {
      throw new AppError("Station not found", 404);
    }

    const durationHours =
      (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
    const pricePerHour =
      stationData.customPricePerHour || stationData.category.basePricePerHour;
    const totalPrice = (
      parseFloat(pricePerHour.toString()) * durationHours
    ).toFixed(2);

    const reservationId = uuidv4();
    const status = isAdminBooking ? "confirmed" : "pending";

    // Create Reservation
    await db.insert(reservations).values({
      id: reservationId,
      stationId,
      userId,
      startTime,
      endTime,
      status,
      totalPrice,
      paymentIntentId: isAdminBooking ? "admin-direct" : uuidv4(),
    });

    // Audit Log
    await logAudit({
      locationId: stationData.category.locationId,
      userId,
      actionType: isAdminBooking
        ? "RESERVATION_MANUAL_APPROVE"
        : "RESERVATION_CREATED",
      details: { reservationId, stationId, startTime, endTime, totalPrice },
    });

    if (!isAdminBooking) {
      // Schedule expiration job (5-minute payment window)
      // Payment is triggered separately via confirmPayment endpoint
      await schedulePaymentExpiration(
        reservationId,
        stationData.category.locationId,
      );
    } else {
      // Emit real-time update for admin direct bookings
      getIO()
        .to(`location:${stationData.category.locationId}`)
        .emit("reservation:update", {
          reservationId,
          status: "confirmed",
          userId,
          slot: { start: startTime, end: endTime },
        });
    }

    logger("success", `Reservation created: ${reservationId}`);

    return {
      id: reservationId,
      status,
      totalPrice,
      message: isAdminBooking
        ? "Booked successfully (admin)"
        : "Pending payment. Complete within 5 minutes.",
    };
  } catch (error) {
    logger(
      "error",
      `Failed to create reservation: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
    throw error;
  } finally {
    // Safe lock release with ownership verification
    await releaseLock(lockKey, lockValue);
  }
};

/**
 * Cancels a reservation with proper authorization checks.
 *
 * @param reservationId - UUID of reservation to cancel
 * @param userId - Clerk user ID requesting cancellation
 * @param canManage - True if user is admin/moderator (bypasses ownership check)
 * @returns Updated reservation object
 */
export const cancelReservation = async (
  reservationId: string,
  userId: string,
  canManage: boolean = false,
) => {
  const reservation = await db.query.reservations.findFirst({
    where: eq(reservations.id, reservationId),
    with: {
      station: {
        with: { category: true },
      },
    },
  });

  if (!reservation) {
    throw new AppError("Reservation not found", 404);
  }

  // Authorization: owner OR admin/moderator
  if (reservation.userId !== userId && !canManage) {
    throw new AppError(
      "Forbidden: You can only cancel your own reservations",
      403,
    );
  }

  // Prevent cancelling already terminal states
  if (["cancelled", "expired"].includes(reservation.status)) {
    throw new AppError(
      `Cannot cancel reservation with status: ${reservation.status}`,
      400,
    );
  }

  // Update status to cancelled
  const [updated] = await db
    .update(reservations)
    .set({
      status: "cancelled",
      updatedAt: new Date(),
    })
    .where(eq(reservations.id, reservationId))
    .returning();

  // Audit log
  await logAudit({
    locationId: reservation.station?.category?.locationId,
    userId,
    actionType: "RESERVATION_CANCELLED",
    details: {
      reservationId,
      cancelledBy: userId,
      originalStatus: reservation.status,
      reason: canManage ? "admin_action" : "user_cancelled",
    },
  });

  // Real-time update via sockets
  const locationId = reservation.station?.category?.locationId;
  if (locationId) {
    getIO()
      .to(`location:${locationId}`)
      .emit("reservation:update", {
        reservationId,
        status: "cancelled",
        userId,
        slot: {
          start: reservation.startTime,
          end: reservation.endTime,
        },
      });
  }

  logger("info", `Reservation ${reservationId} cancelled by ${userId}`);
  return updated;
};

/**
 * Confirms payment for a pending reservation.
 *
 * @param reservationId - UUID of reservation to confirm
 * @param userId - Clerk user ID (must match reservation owner)
 * @returns Payment result object
 */
export const confirmPayment = async (reservationId: string, userId: string) => {
  const reservation = await db.query.reservations.findFirst({
    where: eq(reservations.id, reservationId),
    with: {
      station: {
        with: { category: true },
      },
    },
  });

  if (!reservation) {
    throw new AppError("Reservation not found or unauthorized", 404);
  }

  if (reservation.userId !== userId) {
    throw new AppError(
      "Unauthorized: You can only confirm your own reservations",
      403,
    );
  }

  if (reservation.status !== "pending") {
    throw new AppError(
      `Reservation is not in pending state (current: ${reservation.status})`,
      400,
    );
  }

  const locationId = reservation.station?.category?.locationId;
  if (!locationId) {
    throw new AppError("Could not determine location for reservation", 500);
  }

  // Process Payment Logic (Mock Gateway - 80% success rate)
  const isSuccess = Math.random() > 0.2;

  if (isSuccess) {
    // Update Reservation to confirmed
    const [updated] = await db
      .update(reservations)
      .set({
        status: "confirmed",
        updatedAt: new Date(),
      })
      .where(eq(reservations.id, reservationId))
      .returning();

    // Log Success
    await logAudit({
      locationId,
      userId,
      actionType: "PAYMENT_SUCCESS",
      details: { reservationId, amount: reservation.totalPrice },
    });

    // Emit Real-time Update
    getIO()
      .to(`location:${locationId}`)
      .emit("reservation:update", {
        reservationId,
        status: "confirmed",
        userId,
        slot: {
          start: reservation.startTime,
          end: reservation.endTime,
        },
      });

    logger("success", `Payment confirmed for reservation ${reservationId}`);
    return {
      success: true,
      reservation: updated,
      message: "Payment successful! Your booking is confirmed.",
    };
  } else {
    // Update Reservation to failed
    const [updated] = await db
      .update(reservations)
      .set({
        status: "failed",
        updatedAt: new Date(),
      })
      .where(eq(reservations.id, reservationId))
      .returning();

    // Log Failure
    await logAudit({
      locationId,
      userId,
      actionType: "PAYMENT_FAILED",
      details: {
        reservationId,
        amount: reservation.totalPrice,
        reason: "Simulated gateway failure",
      },
    });

    // Emit Real-time Update
    getIO().to(`location:${locationId}`).emit("reservation:update", {
      reservationId,
      status: "failed",
      userId,
    });

    logger("warn", `Payment failed for reservation ${reservationId}`);
    return {
      success: false,
      reservation: updated,
      message: "Payment failed. Please try again or contact support.",
    };
  }
};

/**
 * Helper: Checks if a time slot is available for a given station.
 * Useful for pre-booking validation or admin tools.
 */
export const isSlotAvailable = async (
  stationId: string,
  startTime: Date,
  endTime: Date,
): Promise<boolean> => {
  const conflict = await db.query.reservations.findFirst({
    where: and(
      eq(reservations.stationId, stationId),
      eq(reservations.status, sql`ANY(${["confirmed", "pending"]})`),
      lt(reservations.startTime, endTime),
      gt(reservations.endTime, startTime),
    ),
  });

  return !conflict;
};

/**
 * Helper: Gets all active reservations for a station within a time range.
 */
export const getStationReservations = async (
  stationId: string,
  startDate: Date,
  endDate: Date,
) => {
  return await db
    .select({
      id: reservations.id,
      userId: reservations.userId,
      startTime: reservations.startTime,
      endTime: reservations.endTime,
      status: reservations.status,
      totalPrice: reservations.totalPrice,
      createdAt: reservations.createdAt,
    })
    .from(reservations)
    .where(
      and(
        eq(reservations.stationId, stationId),
        gte(reservations.startTime, startDate),
        lte(reservations.endTime, endDate),
      ),
    )
    .orderBy(asc(reservations.startTime));
};
