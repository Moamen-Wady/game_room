import { create } from 'zustand';
import { socket, initSocket, disconnectSocket } from '@/config/socket';

interface SocketState {
  isConnected: boolean;
  connect: (locationId?: string) => void;
  disconnect: () => void;
}

export const useSocketStore = create<SocketState>((set) => ({
  isConnected: false,
  connect: (locationId) => {
    const s = initSocket(locationId);
    if (s) {
      s.on('connect', () => set({ isConnected: true }));
      s.on('disconnect', () => set({ isConnected: false }));
    }
  },
  disconnect: () => {
    disconnectSocket();
    set({ isConnected: false });
  },
}));