import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import Dashboard from '@/pages/Dashboard';
import BookingPage from '@/pages/Booking';
import LoginPage from '@/pages/Login';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/booking/:locationId" element={<BookingPage />} />
          <Route path="/my-bookings" element={<div className="p-4">My Bookings (Coming Soon)</div>} />
          <Route path="/admin/overview" element={<div className="p-4">Admin Dashboard (Coming Soon)</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}