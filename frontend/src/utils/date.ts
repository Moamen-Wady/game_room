import { toZonedTime, fromZonedTime, formatInTimeZone } from 'date-fns-tz';

export const toLocalTime = (utcString: string, tz: string = 'UTC') => {
  const date = new Date(utcString);
  return toZonedTime(date, tz);
};

export const toUtcString = (localDate: Date, tz: string = 'UTC') => {
  return fromZonedTime(localDate, tz).toISOString();
};

export const formatDisplay = (date: Date, tz: string, fmt: string = 'HH:mm') => {
  return formatInTimeZone(date, tz, fmt);
};