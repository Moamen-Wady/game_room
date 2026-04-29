import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/useAuthStore';

export let socket: Socket | null = null;

export const initSocket = (locationId?: string) => {
  if (socket) socket.disconnect();
  
  socket = io(import.meta.env.VITE_API_URL, {
    auth: { token: useAuthStore.getState().token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
  });

  if (locationId) {
    socket.emit('join_location', locationId);
  }

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};