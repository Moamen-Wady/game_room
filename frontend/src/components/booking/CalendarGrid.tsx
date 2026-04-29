import { useBookingStore } from '@/store/useBookingStore';
import StatusBadge from '@/components/shared/StatusBadge';

export default function CalendarGrid() {
  const { slots, addSelection } = useBookingStore();
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from(slots.values()).map((slot) => (
        <button
          key={slot.id}
          onClick={() => addSelection(slot)}
          className={`p-4 border rounded-xl text-left transition hover:scale-[1.02] ${
            slot.status === 'available' ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-900/20' :
            slot.status === 'confirmed' ? 'border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-900/20' :
            'border-slate-200 dark:border-slate-700 opacity-60 cursor-not-allowed'
          }`}
          disabled={slot.status !== 'available'}
        >
          <div className="flex justify-between items-start mb-2">
            <span className="font-semibold">{slot.stationId}</span>
            <StatusBadge status={slot.status} />
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {new Date(slot.startTime).toLocaleTimeString()} - {new Date(slot.endTime).toLocaleTimeString()}
          </p>
        </button>
      ))}
    </div>
  );
}