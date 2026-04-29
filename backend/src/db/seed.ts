import { db } from ".";
import { locations, categories, stations } from "./schema";
import { v4 as uuidv4 } from "uuid"; // You might need to install uuid: npm i uuid @types/uuid

const seedDatabase = async () => {
  console.log("🌱 Seeding database...");

  try {
    // 1. Create Default Location
    const locationId = uuidv4();
    await db.insert(locations).values({
      id: locationId,
      name: "Main Arcade Hub",
      address: "123 Gaming Street, Cairo",
      operatingHoursStart: "10:00",
      operatingHoursEnd: "02:00", // Next day
      timezone: "Africa/Cairo",
      isActive: true,
    });
    console.log(`✅ Created location: Main Arcade Hub (${locationId})`);

    // 2. Create Categories
    const categoryData = [
      { name: "PlayStation", price: "50.00", color: "#003791" }, // Blue
      { name: "PC Gaming", price: "60.00", color: "#00FF00" }, // Green
      { name: "Pool", price: "40.00", color: "#8B4513" }, // Brown
      { name: "PingPong", price: "30.00", color: "#FF4500" }, // Orange
    ];

    const categoryIds: Record<string, string> = {};

    for (const cat of categoryData) {
      const id = uuidv4();
      categoryIds[cat.name] = id;
      await db.insert(categories).values({
        id,
        locationId,
        name: cat.name,
        basePricePerHour: cat.price,
        colorCode: cat.color,
        isActive: true,
      });
      console.log(`✅ Created category: ${cat.name}`);
    }

    // 3. Create Stations (9 per category)
    let stationCount = 0;
    for (const [catName, catId] of Object.entries(categoryIds)) {
      for (let i = 1; i <= 9; i++) {
        await db.insert(stations).values({
          id: uuidv4(),
          categoryId: catId,
          stationNumber: i,
          isActive: true,
        });
        stationCount++;
      }
    }
    console.log(`✅ Created ${stationCount} stations.`);

    console.log("🎉 Seeding completed successfully!");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
};

seedDatabase();
