import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useBookingStore } from '@/store/useBookingStore';
import { useRealTimeUpdates } from '@/hooks/useSocket';
import CalendarGrid from '@/components/booking/CalendarGrid';
import PaymentModal from '@/components/booking/PaymentModal';

export default function BookingPage() {
  const { locationId } = useParams();
  const { selection, slots } = useBookingStore();
  const [modalOpen, setModalOpen] = useState(false);
  
  useRealTimeUpdates(locationId);

  // Mock data injection for scaffold
  useEffect(() => {
    const mockSlots = Array.from({ length: 9 }).map((_, i) => ({
      id: `res-${i}-${Date.now()}`,
      stationId: `Station ${i + 1}`,
      status: (['available', 'pending', 'confirmed', 'taken'][i % 4]) as any,
      startTime: new Date().toISOString(),
      endTime: new Date(Date.now() + 3600000).toISOString(),
    }));
    useBookingStore.getState().setSlots(mockSlots);
  }, []);

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      <div className="flex-1">
        <h1 className="text-2xl font-bold mb-4">Available Slots</h1>
        <CalendarGrid />
      </div>
      <div className="lg:w-80 p-6 bg-white dark:bg-slate-800 rounded-2xl shadow-sm h-fit sticky top-4">
        <h2 className="text-lg font-semibold mb-2">Summary</h2>
        <p className="text-sm text-slate-500 mb-4">{selection.length} slot(s) selected</p>
        <button 
          disabled={selection.length === 0}
          onClick={() => setModalOpen(true)}
          className="w-full py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50 hover:bg-indigo-700 transition"
        >
          Book Now
        </button>
      </div>
      <PaymentModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}