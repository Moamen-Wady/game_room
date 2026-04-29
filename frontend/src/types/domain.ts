export interface Location { id: string; name: string; address: string; timezone: string; operatingHoursStart: string; operatingHoursEnd: string; }
export interface Category { id: string; name: string; basePricePerHour: string; colorCode: string; }
export interface Station { id: string; stationNumber: number; categoryId: string; customPricePerHour: string | null; }
export interface Reservation { id: string; stationId: string; userId: string; startTime: string; endTime: string; status: string; totalPrice: string; }