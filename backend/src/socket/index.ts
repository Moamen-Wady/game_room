import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import logger from "../utils/logger";

let io: Server;

export const initSocket = (server: HttpServer) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "*",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.on("connection", (socket: Socket) => {
    logger("info", `Client connected: ${socket.id}`);

    socket.on("join_location", (locationId: string) => {
      socket.join(`location:${locationId}`);
      logger("debug", `Socket ${socket.id} joined location ${locationId}`);
    });

    socket.on("join_station", (stationId: string) => {
      socket.join(`station:${stationId}`);
      logger("debug", `Socket ${socket.id} joined station ${stationId}`);
    });

    socket.on("disconnect", () => {
      logger("info", `Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO not initialized. Call initSocket first.");
  }
  return io;
};

/**
 * Emit status update to both station and location rooms for consistency
 */
export const emitStatusUpdate = (
  stationId: string,
  locationId: string,
  data: any,
) => {
  const io = getIO();
  // Emit to station room for grid view
  io.to(`station:${stationId}`).emit("reservation_update", data);
  // Emit to location room for list/calendar views
  io.to(`location:${locationId}`).emit("reservation_update", data);
};
