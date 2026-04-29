import { Request, Response, NextFunction } from 'express';
import { getAuth } from '@clerk/express';
import { eq } from 'drizzle-orm';
import db from '../db';
import { userRoles } from '../db/schema';
import logger from '../utils/logger';

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, sessionId } = getAuth(req);
    
    if (!userId || !sessionId) {
      logger('warn', 'Unauthorized access attempt: Missing Clerk auth');
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Fetch role from DB
    const userRoleRecord = await db.query.userRoles.findFirst({
      where: eq(userRoles.clerkId, userId),
    });

    // If no record exists, default to 'user' (or create one implicitly if you prefer)
    const role = userRoleRecord ? userRoleRecord.role : 'user';

    req.auth = { userId, sessionId, role };
    next();
  } catch (error) {
    logger('error', 'Auth middleware error', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const requireRole = (...roles: ('admin' | 'moderator' | 'user')[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth || !req.auth.role) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!roles.includes(req.auth.role)) {
      logger('warn', `Forbidden access by ${req.auth.userId} with role ${req.auth.role}`);
      return res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
    }
    next();
  };
};