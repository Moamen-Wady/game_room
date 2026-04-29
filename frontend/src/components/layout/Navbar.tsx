import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { Link } from 'react-router-dom';

export default function Navbar() {
  const { role } = useAuthStore();
  return (
    <nav className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold text-indigo-600 dark:text-indigo-400">ArcadeBook</Link>
        <div className="flex gap-2">
          <Link to="/dashboard"><Button variant="light">Locations</Button></Link>
          <Link to="/my-bookings"><Button variant="light">My Bookings</Button></Link>
          {role === 'admin' && <Link to="/admin/overview"><Button color="primary">Admin</Button></Link>}
        </div>
      </div>
    </nav>
  );
}