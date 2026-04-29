export const STATUS_COLORS = {
  available: { light: 'bg-emerald-50 text-emerald-700', dark: 'bg-emerald-900/30 text-emerald-400' },
  pending: { light: 'bg-amber-50 text-amber-700', dark: 'bg-amber-900/30 text-amber-400' },
  confirmed: { light: 'bg-blue-50 text-blue-700', dark: 'bg-blue-900/30 text-blue-400' },
  taken: { light: 'bg-slate-100 text-slate-400', dark: 'bg-slate-800 text-slate-500' },
  expired: { light: 'bg-red-50 text-red-700', dark: 'bg-red-900/30 text-red-400' },
} as const;

export const MAX_BOOKING_HOURS = 6;
export const MIN_SLOT_MINUTES = 30;