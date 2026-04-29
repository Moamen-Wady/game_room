import { User } from "@clerk/express";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        sessionId: string;
        role?: "admin" | "moderator" | "user";
      };
    }
  }
}

export {};
