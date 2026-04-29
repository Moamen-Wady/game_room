import { eq, and, gte, lte, sql, desc } from "drizzle-orm";
import db from "../db";
import { reservations, auditLogs, stations, categories } from "../db/schema";
import { subMonths, subHours } from "date-fns"; // ← FIXED: Added subHours

export const getRevenueStats = async (
  locationId?: string,
  startDate?: Date,
  endDate?: Date,
) => {
  const start = startDate || subMonths(new Date(), 1);
  const end = endDate || new Date();

  const query = db
    .select({
      totalRevenue: sql<string>`SUM(${reservations.totalPrice})`,
      count: sql<number>`COUNT(*)`,
    })
    .from(reservations)
    .innerJoin(stations, eq(reservations.stationId, stations.id))
    .innerJoin(categories, eq(stations.categoryId, categories.id))
    .where(
      and(
        eq(reservations.status, "confirmed"),
        gte(reservations.startTime, start),
        lte(reservations.startTime, end),
        locationId ? eq(categories.locationId, locationId) : undefined,
      ),
    );

  const result = await query;
  return {
    totalRevenue: parseFloat(result[0].totalRevenue || "0"),
    bookingCount: parseInt(result[0].count?.toString() || "0"),
  };
};

export const getUtilizationStats = async (locationId?: string) => {
  const last24hStart = subHours(new Date(), 24);

  const booked = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(reservations)
    .innerJoin(stations, eq(reservations.stationId, stations.id))
    .innerJoin(categories, eq(stations.categoryId, categories.id))
    .where(
      and(
        eq(reservations.status, "confirmed"),
        gte(reservations.startTime, last24hStart),
        locationId ? eq(categories.locationId, locationId) : undefined,
      ),
    );

  return {
    bookingsLast24h: booked[0].count,
  };
};

export const getAuditLogs = async (filters: {
  locationId?: string;
  actionType?: string;
  userId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
}) => {
  const {
    locationId,
    actionType,
    userId,
    startDate,
    endDate,
    limit = 50,
  } = filters;

  const conditions = [];
  if (locationId) conditions.push(eq(auditLogs.locationId, locationId));
  if (actionType) conditions.push(eq(auditLogs.actionType, actionType as any));
  if (userId) conditions.push(eq(auditLogs.userId, userId));
  if (startDate) conditions.push(gte(auditLogs.createdAt, startDate));
  if (endDate) conditions.push(lte(auditLogs.createdAt, endDate));

  const logs = await db
    .select()
    .from(auditLogs)
    .where(and(...conditions))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit);

  return logs;
};
