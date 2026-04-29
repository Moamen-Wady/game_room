import { Button } from '@/components/ui/Button';
import { Link } from 'react-router-dom';

const MOCK_LOCATIONS = [
  { id: '1', name: 'Main Arcade Hub', address: 'Cairo, EG' },
  { id: '2', name: 'Alex Branch', address: 'Alex, EG' },
];

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Select Location</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {MOCK_LOCATIONS.map(loc => (
          <div key={loc.id} className="p-6 border rounded-2xl bg-white dark:bg-slate-800 shadow-sm">
            <h2 className="text-lg font-semibold">{loc.name}</h2>
            <p className="text-sm text-slate-500 mb-4">{loc.address}</p>
            <Link to={`/booking/${loc.id}`}>
              <Button color="primary" fullWidth>View Stations</Button>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}