import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, real, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  callsign: text('callsign').notNull().default('CG_COMMANDER'),
  level: integer('level').notNull().default(0),
  xp: integer('xp').notNull().default(0),
  gold: integer('gold').notNull().default(0),
  diamonds: integer('diamonds').notNull().default(0),
  selectedHero: text('selected_hero').notNull().default('cyber_frost'),
  selectedVehicle: text('selected_vehicle').notNull().default('harvester'),
  selectedSkin: text('selected_skin').notNull().default('dragon_gold'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const proceduralWorlds = pgTable('procedural_worlds', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  seed: text('seed').notNull(),
  title: text('title').notNull(),
  biome: text('biome').notNull().default('canyon_gold'),
  roughness: real('roughness').notNull().default(1.0),
  structureDensity: real('structure_density').notNull().default(1.0),
  loreSummary: text('lore_summary').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const matchRecords = pgTable('match_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  worldSeed: text('world_seed').notNull(),
  mode: text('mode').notNull().default('BR'),
  heroId: text('hero_id').notNull(),
  vehicleId: text('vehicle_id').notNull(),
  kills: integer('kills').notNull().default(0),
  victory: boolean('victory').notNull().default(false),
  xpEarned: integer('xp_earned').notNull().default(0),
  durationSec: integer('duration_sec').notNull().default(0),
  narrativeSummary: text('narrative_summary').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const narrativeLogs = pgTable('narrative_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  worldSeed: text('world_seed').notNull(),
  modelUsed: text('model_used').notNull(),
  category: text('category').notNull(),
  prompt: text('prompt').notNull(),
  responseText: text('response_text').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  proceduralWorlds: many(proceduralWorlds),
  matchRecords: many(matchRecords),
  narrativeLogs: many(narrativeLogs),
}));

export const proceduralWorldsRelations = relations(proceduralWorlds, ({ one }) => ({
  owner: one(users, {
    fields: [proceduralWorlds.userId],
    references: [users.id],
  }),
}));

export const matchRecordsRelations = relations(matchRecords, ({ one }) => ({
  player: one(users, {
    fields: [matchRecords.userId],
    references: [users.id],
  }),
}));

export const narrativeLogsRelations = relations(narrativeLogs, ({ one }) => ({
  player: one(users, {
    fields: [narrativeLogs.userId],
    references: [users.id],
  }),
}));
