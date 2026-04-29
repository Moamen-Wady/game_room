import { Request, Response, NextFunction } from "express";
import { z, ZodError } from "zod";
import {
  createReservation,
  cancelReservation,
  confirmPayment as confirmPaymentService,
} from "../services/reservation.service";
import { AppError } from "../middleware/error.middleware";
import logger from "../utils/logger";
import db from "../db";
import { reservations } from "../db/schema";
import { eq, and, lt, gt, desc } from "drizzle-orm";
import { isValid } from "date-fns";

// Validation Schema - Zod v4 compatible
const createReservationSchema = z.object({
  stationId: z.string().uuid(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
});

export const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) throw new AppError("Unauthorized", 401);

    const body = createReservationSchema.parse(req.body);
    const isAdmin = req.auth?.role === "admin";

    // Validate dates logically before passing to service
    const start = new Date(body.startTime);
    const end = new Date(body.endTime);

    if (!isValid(start) || !isValid(end)) {
      throw new AppError("Invalid date format", 400);
    }
    if (end <= start) {
      throw new AppError("End time must be after start time", 400);
    }

    // ✅ FIX 2: Pass individual params matching service signature
    const reservation = await createReservation(
      userId,
      body.stationId,
      start,
      end,
      isAdmin, // maps to isAdminBooking
    );

    logger("success", `Booking created: ${reservation.id} by ${userId}`);
    res.status(201).json({ success: true, data: reservation });
  } catch (error) {
    // ✅ FIX 3: Zod v4 uses .issues instead of .errors
    if (error instanceof ZodError) {
      return next(
        new AppError(`Validation error: ${error.issues[0].message}`, 400),
      );
    }
    next(error);
  }
};

export const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // ✅ FIX 4 & 6: Cast req.params to ensure id is typed as string
    const { id } = req.params as { id: string };
    const userId = req.auth?.userId;
    const role = req.auth?.role;

    if (!userId) throw new AppError("Unauthorized", 401);

    // Check ownership or role
    const existing = await db.query.reservations.findFirst({
      // ✅ FIX 4: id is now typed as string, no more string[] conflict
      where: eq(reservations.id, id),
    });

    if (!existing) throw new AppError("Reservation not found", 404);

    const isOwner = existing.userId === userId;
    const canManage = role === "admin" || role === "moderator";

    if (!isOwner && !canManage) {
      throw new AppError(
        "Forbidden: You can only cancel your own reservations",
        403,
      );
    }

    const updated = await cancelReservation(id, userId, canManage);

    logger("info", `Booking cancelled: ${id} by ${userId}`);
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const getStationAvailability = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { stationId, date } = req.query;
    if (!stationId || !date)
      throw new AppError("Missing stationId or date", 400);

    const start = new Date(date as string);
    if (!isValid(start)) throw new AppError("Invalid date format", 400);

    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);

    const bookedSlots = await db
      .select({
        id: reservations.id,
        startTime: reservations.startTime,
        endTime: reservations.endTime,
        status: reservations.status,
        userId: reservations.userId,
      })
      .from(reservations)
      .where(
        and(
          eq(reservations.stationId, stationId as string),
          eq(reservations.status, "confirmed"),
          lt(reservations.startTime, end),
          gt(reservations.endTime, start),
        ),
      );

    res.json({ success: true, data: bookedSlots });
  } catch (error) {
    next(error);
  }
};

export const getUserReservations = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) throw new AppError("Unauthorized", 401);

    const myReservations = await db
      .select({
        id: reservations.id,
        stationId: reservations.stationId,
        startTime: reservations.startTime,
        endTime: reservations.endTime,
        status: reservations.status,
        totalPrice: reservations.totalPrice,
        createdAt: reservations.createdAt,
      })
      .from(reservations)
      .where(eq(reservations.userId, userId))
      // ✅ FIX 5: Use desc() helper instead of callback for orderBy
      .orderBy(desc(reservations.startTime))
      .limit(50);

    res.json({ success: true, data: myReservations });
  } catch (error) {
    next(error);
  }
};

export const confirmPayment = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // ✅ FIX 6: Cast req.params to ensure id is string
    const { id } = req.params as { id: string };
    const userId = req.auth?.userId;

    if (!userId) throw new AppError("Unauthorized", 401);

    const result = await confirmPaymentService(id, userId);

    res.json({
      success: result.success,
      data: result,
      message: result.success
        ? "Payment confirmed!"
        : "Payment failed. Please try again.",
    });
  } catch (error) {
    next(error);
  }
};
