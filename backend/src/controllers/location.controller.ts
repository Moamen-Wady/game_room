import { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import db from "../db";
import { locations } from "../db/schema";
import {
  createLocationWithDefaults,
  updateLocationDetails,
} from "../services/location.service";

export const getAllLocations = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await db.query.locations.findMany({
      with: {
        categories: {
          with: { stations: true },
        },
      },
      // ✅ FIX 2: Use direct `eq()` with imported table reference
      // Avoids TS callback inference conflicts & "Two different types" error
      // Turned out to be a known error with drizzle + ts
      where: eq(locations.isActive, true),
    });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createLocation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { name, address, operatingHoursStart, operatingHoursEnd } = req.body;
    const userId = req.auth!.userId;

    const newLoc = await createLocationWithDefaults(
      name,
      address,
      userId,
      operatingHoursStart,
      operatingHoursEnd,
    );

    res.status(201).json({ success: true, data: newLoc });
  } catch (error) {
    next(error);
  }
};

export const updateLocation = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // ✅ FIX 1: Explicitly cast `req.params` to ensure `id` is typed as `string`
    const { id } = req.params as { id: string };
    const updates = req.body;
    const userId = req.auth!.userId;

    const updated = await updateLocationDetails(id, updates, userId);
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};
