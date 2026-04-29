import { STATUS_COLORS } from '@/config/constants';

export default function StatusBadge({ status }: { status: string }) {
  const styles = STATUS_COLORS[status as keyof typeof STATUS_COLORS] || STATUS_COLORS.taken;
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles.light} dark:${styles.dark} transition-colors`}>
      {status.toUpperCase()}
    </span>
  );
}