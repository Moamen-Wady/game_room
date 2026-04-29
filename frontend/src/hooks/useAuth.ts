import { useEffect } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { api } from '@/config/api';

export const useFetchUser = () => {
  const { setAuth } = useAuthStore();
  useEffect(() => {
    const fetchRole = async () => {
      try {
        // Assumes /api/users/me is mounted in backend
        const { data } = await api.get('/users/me');
        // In production, get token from Clerk session, here we mock for scaffold
        setAuth('mock-token-123', data.data.userId, data.data.role);
      } catch {}
    };
    fetchRole();
  }, [setAuth]);
};