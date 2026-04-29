export const calculatePrice = (start: Date, end: Date, hourlyRate: number) => {
  const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  return (hours * hourlyRate).toFixed(2);
};