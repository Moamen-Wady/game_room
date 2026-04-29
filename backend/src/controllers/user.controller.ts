import { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import db from "../db";
import { userRoles } from "../db/schema";
import { AppError } from "../middleware/error.middleware";

export const getCurrentUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) throw new AppError("Unauthorized", 401);

    const roleRecord = await db.query.userRoles.findFirst({
      where: eq(userRoles.clerkId, userId),
      columns: { role: true },
    });

    res.json({
      success: true,
      data: {
        userId,
        role: roleRecord?.role || "user",
      },
    });
  } catch (error) {
    next(error);
  }
};
