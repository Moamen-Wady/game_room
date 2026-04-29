import { useEffect } from "react";
import { socket } from "@/config/socket";
import { useBookingStore } from "@/store/useBookingStore";

export const useRealTimeUpdates = (locationId?: string) => {
  const { updateSlotFromSocket } = useBookingStore();

  useEffect(() => {
    if (!socket || !locationId) return;

    const handler = (data: any) => updateSlotFromSocket(data);
    socket.on("reservation:update", handler);

    return () => {
      socket?.off("reservation:update", handler);
    };
  }, [locationId, updateSlotFromSocket]);
};
