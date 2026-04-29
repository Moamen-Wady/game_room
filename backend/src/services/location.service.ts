import { eq } from 'drizzle-orm';
import db from '../db';
import { locations, categories, stations } from '../db/schema';
import { logAudit } from './audit.service';
import { AppError } from '../middleware/error.middleware';

export const createLocationWithDefaults = async (
  name: string,
  address: string,
  userId: string,
  operatingHoursStart = '10:00',
  operatingHoursEnd = '22:00'
) => {
  const [newLoc] = await db.insert(locations).values({
    name,
    address,
    operatingHoursStart,
    operatingHoursEnd,
  }).returning();

  // Create default categories
  const defaultCategories = [
    { name: 'PlayStation', basePricePerHour: '50.00', colorCode: '#4F46E5' },
    { name: 'PC Gaming', basePricePerHour: '50.00', colorCode: '#10B981' },
    { name: 'Pool', basePricePerHour: '40.00', colorCode: '#F59E0B' },
    { name: 'PingPong', basePricePerHour: '30.00', colorCode: '#EF4444' },
  ];

  for (const cat of defaultCategories) {
    const [newCat] = await db.insert(categories).values({
      locationId: newLoc.id,
      name: cat.name,
      basePricePerHour: cat.basePricePerHour,
      colorCode: cat.colorCode,
    }).returning();

    // Create 9 stations per category
    const stationInserts = [];
    for (let i = 1; i <= 9; i++) {
      stationInserts.push({
        categoryId: newCat.id,
        stationNumber: i,
      });
    }
    await db.insert(stations).values(stationInserts);
  }

  await logAudit({
    locationId: newLoc.id,
    userId,
    actionType: 'LOCATION_UPDATED',
    details: { action: 'created', name },
  });

  return newLoc;
};

export const updateLocationDetails = async (
  id: string,
  updates: Partial<typeof locations.$inferInsert>,
  userId: string
) => {
  const [updated] = await db.update(locations)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(locations.id, id))
    .returning();

  if (!updated) {
    throw new AppError('Location not found', 404);
  }

  await logAudit({
    locationId: id,
    userId,
    actionType: 'LOCATION_UPDATED',
    details: { action: 'updated', fields: Object.keys(updates) },
  });

  return updated;
};