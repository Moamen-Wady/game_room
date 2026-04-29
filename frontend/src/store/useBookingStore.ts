import { create } from 'zustand';

interface SlotStatus {
  id: string;
  stationId: string;
  status: 'available' | 'pending' | 'confirmed' | 'taken' | 'expired';
  startTime: string;
  endTime: string;
  userId?: string;
}

interface BookingState {
  selectedDate: Date;
  slots: Map<string, SlotStatus>;
  selection: SlotStatus[];
  setSlots: (slots: SlotStatus[]) => void;
  addSelection: (slot: SlotStatus) => void;
  clearSelection: () => void;
  updateSlotFromSocket: (data: { reservationId: string; status: string; userId: string }) => void;
}

export const useBookingStore = create<BookingState>((set, get) => ({
  selectedDate: new Date(),
  slots: new Map(),
  selection: [],
  setSlots: (slots) => {
    const map = new Map();
    slots.forEach(s => map.set(s.id, s));
    set({ slots: map });
  },
  addSelection: (slot) => {
    const current = get().selection;
    const exists = current.find(s => s.id === slot.id);
    if (exists) {
      set({ selection: current.filter(s => s.id !== slot.id) });
    } else {
      set({ selection: [...current, slot] });
    }
  },
  clearSelection: () => set({ selection: [] }),
  updateSlotFromSocket: ({ reservationId, status, userId }) => {
    const map = new Map(get().slots);
    for (const [key, slot] of map) {
      if (key === reservationId) {
        map.set(key, { ...slot, status: status as any, userId });
      }
    }
    set({ slots: map });
  },
}));