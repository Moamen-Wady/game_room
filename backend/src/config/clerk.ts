import { clerkMiddleware } from "@clerk/express";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.CLERK_SECRET_KEY || !process.env.CLERK_PUBLISHABLE_KEY) {
  throw new Error("Missing Clerk environment variables");
}

export const authenticate = clerkMiddleware({
  debug: process.env.NODE_ENV === "development",
});

export default authenticate;
