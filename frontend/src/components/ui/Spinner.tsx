import { Spinner } from '@heroui/spinner';
export default function LoadingSpinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return <div className="flex justify-center py-8"><Spinner size={size} /></div>;
}