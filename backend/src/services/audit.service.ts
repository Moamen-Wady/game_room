import db from "../db";
import { auditLogs } from "../db/schema";
import logger from "../utils/logger";

interface LogAuditParams {
  locationId?: string;
  userId?: string;
  actionType: any; // Matches logTypeEnum
  details?: any;
}

export const logAudit = async ({
  locationId,
  userId,
  actionType,
  details,
}: LogAuditParams) => {
  try {
    await db.insert(auditLogs).values({
      locationId,
      userId,
      actionType,
      details: details ? JSON.stringify(details) : null,
    });
    logger("info", `Audit Log: ${actionType}`, { userId, locationId });
  } catch (error) {
    logger("error", "Failed to write audit log", error);
    // Do not throw to prevent breaking the main flow, but log the error
  }
};
