import { pgTable, varchar, timestamp, pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['admin', 'moderator', 'user']);

export const userRoles = pgTable('user_roles', {
  clerkId: varchar('clerk_id', { length: 255 }).primaryKey().notNull(),
  role: userRoleEnum('role').notNull().default('user'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});