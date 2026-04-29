import { Queue } from 'bullmq';
import redis from '../config/redis';

export const paymentQueue = new Queue('payment-processing', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  },
});

export default paymentQueue;