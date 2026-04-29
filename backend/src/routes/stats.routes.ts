import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware";
import {
  getRevenueStats,
  getUtilizationStats,
  getAuditLogs,
} from "../services/stats.service";
import { z } from "zod";

const router = Router();

router.use(requireAuth);

// Moderators and Admins only
router.get(
  "/revenue",
  requireRole("admin", "moderator"),
  async (req, res, next) => {
    try {
      const { locationId, start, end } = req.query as {
        locationId: string;
        start: string;
        end: string;
      };
      const stats = await getRevenueStats(
        locationId as string,
        start ? new Date(start) : undefined,
        end ? new Date(end) : undefined,
      );
      res.json({ success: true, data: stats });
    } catch (e) {
      next(e);
    }
  },
);

router.get(
  "/utilization",
  requireRole("admin", "moderator"),
  async (req, res, next) => {
    try {
      const { locationId } = req.query;
      const stats = await getUtilizationStats(locationId as string);
      res.json({ success: true, data: stats });
    } catch (e) {
      next(e);
    }
  },
);

router.get(
  "/logs",
  requireRole("admin", "moderator"),
  async (req, res, next) => {
    try {
      const schema = z.object({
        locationId: z.string().uuid().optional(),
        actionType: z.string().optional(),
        userId: z.string().optional(),
        startDate: z.string().datetime().optional(),
        endDate: z.string().datetime().optional(),
        limit: z.coerce.number().default(50),
      });
      const filters = schema.parse(req.query);

      const logs = await getAuditLogs({
        ...filters,
        startDate: filters.startDate ? new Date(filters.startDate) : undefined,
        endDate: filters.endDate ? new Date(filters.endDate) : undefined,
      });

      res.json({ success: true, data: logs });
    } catch (e) {
      next(e);
    }
  },
);

export default router;
