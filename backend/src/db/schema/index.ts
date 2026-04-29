import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
  decimal,
  boolean,
  pgEnum,
  text,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const reservationStatusEnum = pgEnum("reservation_status", [
  "pending",
  "confirmed",
  "cancelled",
  "failed",
  "expired",
]);

export const logTypeEnum = pgEnum("log_type", [
  "RESERVATION_CREATED",
  "PAYMENT_SUCCESS",
  "PAYMENT_FAILED",
  "PAYMENT_EXPIRED",
  "RESERVATION_CANCELLED",
  "RESERVATION_MANUAL_APPROVE",
  "ROLE_CHANGED",
  "LOCATION_UPDATED",
  "STATION_UPDATED",
  "CATEGORY_UPDATED",
]);

export const userRoleEnum = pgEnum("user_role", ["admin", "moderator", "user"]);

// Locations
export const locations = pgTable("locations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  address: text("address"),
  operatingHoursStart: varchar("operating_hours_start", { length: 5 })
    .notNull()
    .default("10:00"),
  operatingHoursEnd: varchar("operating_hours_end", { length: 5 })
    .notNull()
    .default("22:00"),
  timezone: varchar("timezone", { length: 50 })
    .notNull()
    .default("Africa/Cairo"), // ✅ ADDED
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Categories
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  locationId: uuid("location_id")
    .references(() => locations.id, { onDelete: "cascade" })
    .notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  basePricePerHour: decimal("base_price_per_hour", {
    precision: 10,
    scale: 2,
  }).notNull(),
  colorCode: varchar("color_code", { length: 7 }).default("#FFFFFF"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Stations
export const stations = pgTable("stations", {
  id: uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id")
    .references(() => categories.id, { onDelete: "cascade" })
    .notNull(),
  stationNumber: integer("station_number").notNull(),
  customPricePerHour: decimal("custom_price_per_hour", {
    precision: 10,
    scale: 2,
  }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Reservations
export const reservations = pgTable("reservations", {
  id: uuid("id").primaryKey().defaultRandom(),
  stationId: uuid("station_id")
    .references(() => stations.id, { onDelete: "cascade" })
    .notNull(),
  userId: varchar("user_id", { length: 255 }).notNull(), // Clerk ID
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  status: reservationStatusEnum("status").notNull().default("pending"),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  paymentIntentId: varchar("payment_intent_id", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Audit Logs
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  locationId: uuid("location_id").references(() => locations.id, {
    onDelete: "set null",
  }),
  userId: varchar("user_id", { length: 255 }),
  actionType: logTypeEnum("action_type").notNull(),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User Roles (Links Clerk ID to App Role) - FIXED: Single definition, clerkId as PK
export const userRoles = pgTable("user_roles", {
  clerkId: varchar("clerk_id", { length: 255 }).primaryKey().notNull(),
  role: userRoleEnum("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Relations
export const locationRelations = relations(locations, ({ many }) => ({
  categories: many(categories),
  auditLogs: many(auditLogs),
}));

export const categoryRelations = relations(categories, ({ one, many }) => ({
  location: one(locations, {
    fields: [categories.locationId],
    references: [locations.id],
  }),
  stations: many(stations),
}));

export const stationRelations = relations(stations, ({ one, many }) => ({
  category: one(categories, {
    fields: [stations.categoryId],
    references: [categories.id],
  }),
  reservations: many(reservations),
}));

export const reservationRelations = relations(reservations, ({ one }) => ({
  station: one(stations, {
    fields: [reservations.stationId],
    references: [stations.id],
  }),
}));

export const auditLogRelations = relations(auditLogs, ({ one }) => ({
  location: one(locations, {
    fields: [auditLogs.locationId],
    references: [locations.id],
  }),
}));

export const userRoleRelations = relations(userRoles, ({}) => ({
  // No direct DB relation to other tables as ClerkID is external
}));
