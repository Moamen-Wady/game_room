import { z } from 'zod';

export const bookingSchema = z.object({
  stationId: z.string().uuid(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
}).refine((d) => new Date(d.endTime) > new Date(d.startTime), {
  message: 'End time must be after start time',
  path: ['endTime'],
});