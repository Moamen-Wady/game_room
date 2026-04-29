import express from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import dotenv from "dotenv";

import { initSocket } from "./socket";
import { checkDbHealth } from "./db";
import { checkRedisHealth } from "./config/redis";
import { errorHandler } from "./middleware/error.middleware";
import logger from "./utils/logger";

import userRoutes from "./routes/users.routes";
import reservationRoutes from "./routes/reservations.routes";
import locationRoutes from "./routes/locations.routes";
import statsRoutes from "./routes/stats.routes";
import paymentWorker from "./workers/payment.worker";
import { authenticate } from "./config/clerk";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || "*", credentials: true }));
app.use(compression());
app.use(express.json());

// Clerk Auth Middleware (configured instance)
app.use(authenticate);

// Health Check Route
app.get("/health", async (req, res) => {
  try {
    const dbOk = await checkDbHealth();
    const redisOk = await checkRedisHealth();
    const status = dbOk && redisOk ? 200 : 503;
    res.status(status).json({
      status: dbOk && redisOk ? "ok" : "degraded",
      database: dbOk ? "connected" : "disconnected",
      redis: redisOk ? "connected" : "disconnected",
    });
  } catch (error) {
    res.status(503).json({ status: "error", message: "Health check failed" });
  }
});

// Routes
app.use("/api/reservations", reservationRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/users", userRoutes);

// Global Error Handler
app.use(errorHandler);

// Start Server
const start = async () => {
  try {
    // Initialize Socket.IO
    initSocket(server);

    // ✅ BullMQ v5: Workers auto-start on instantiation.
    // Calling .start() is deprecated and throws TS errors.
    // paymentWorker.start(); // ← REMOVED

    server.listen(PORT, () => {
      logger("success", `Server running on port ${PORT}`);
      logger("info", `Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    logger("error", "Failed to start server", error);
    process.exit(1);
  }
};

start();

// Graceful Shutdown (Production: SIGTERM)
process.on("SIGTERM", async () => {
  logger("info", "SIGTERM received. Shutting down gracefully...");
  server.close(async () => {
    // ✅ BullMQ v5: Use .close() to finish current jobs & release Redis connections
    await paymentWorker.close();
    logger("info", "Worker closed. Exiting...");
    process.exit(0);
  });
});

// Graceful Shutdown (Development: Ctrl+C)
process.on("SIGINT", async () => {
  logger("info", "SIGINT received. Shutting down gracefully...");
  server.close(async () => {
    await paymentWorker.close();
    logger("info", "Worker closed. Exiting...");
    process.exit(0);
  });
});
