import { differenceInMinutes } from 'date-fns';

/**
 * Calculates total price based on duration and hourly rate.
 * Minimum booking is 30 mins.
 */
export const calculatePrice = (startTime: Date, endTime: Date, hourlyRate: number) => {
  const durationMinutes = differenceInMinutes(endTime, startTime);
  
  if (durationMinutes < 30) {
    throw new Error('Minimum booking duration is 30 minutes');
  }
  
  if (durationMinutes > 360) { // 6 hours
    throw new Error('Maximum booking duration is 6 hours');
  }

  // Calculate price: (minutes / 60) * rate
  // Round to 2 decimal places
  const price = (durationMinutes / 60) * hourlyRate;
  return parseFloat(price.toFixed(2));
};

/**
 * Validates that slots are consecutive and within limits
 */
export const validateTimeSlots = (start: Date, end: Date) => {
  const diff = differenceInMinutes(end, start);
  
  if (diff % 30 !== 0) {
    throw new Error('Bookings must be in 30-minute increments');
  }
  
  if (diff < 30 || diff > 360) {
    throw new Error('Booking must be between 30 minutes and 6 hours');
  }
  
  if (start.getTime() <= Date.now()) {
    throw new Error('Start time must be in the future');
  }

  return true;
};