import { useBookingStore } from '@/store/useBookingStore';
import { api } from '@/config/api';
import { toast } from 'sonner';

export const useBooking = () => {
  const { selection, clearSelection } = useBookingStore();

  const submitBooking = async (stationId: string, start: string, end: string) => {
    try {
      const { data } = await api.post('/reservations', { stationId, startTime: start, endTime: end });
      toast.success(data.data.message || 'Booking created!');
      clearSelection();
      return data.data;
    } catch {
      toast.error('Booking failed. Slot may have been taken.');
    }
  };

  return { selection, submitBooking, clearSelection };
};