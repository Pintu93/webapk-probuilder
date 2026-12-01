import { count, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { matchRecords, narrativeLogs, proceduralWorlds, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, callsign?: string) {
  try {
    const cleanCallsign = (callsign || email.split('@')[0] || 'CG_COMMANDER')
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, '_')
      .slice(0, 24);

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        callsign: cleanCallsign || 'CG_COMMANDER',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize player profile.', { cause: error });
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    callsign?: string;
    level?: number;
    xp?: number;
    gold?: number;
    diamonds?: number;
    selectedHero?: string;
    selectedVehicle?: string;
    selectedSkin?: string;
  }
) {
  try {
    const safeUpdates: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof updates.callsign === 'string' && updates.callsign.trim()) {
      safeUpdates.callsign = updates.callsign.trim().slice(0, 32);
    }
    if (typeof updates.level === 'number' && Number.isFinite(updates.level)) {
      safeUpdates.level = Math.max(0, Math.min(999, Math.floor(updates.level)));
    }
    if (typeof updates.xp === 'number' && Number.isFinite(updates.xp)) {
      safeUpdates.xp = Math.max(0, Math.min(1000000, Math.floor(updates.xp)));
    }
    if (typeof updates.gold === 'number' && Number.isFinite(updates.gold)) {
      safeUpdates.gold = Math.max(0, Math.min(10000000, Math.floor(updates.gold)));
    }
    if (typeof updates.diamonds === 'number' && Number.isFinite(updates.diamonds)) {
      safeUpdates.diamonds = Math.max(0, Math.min(10000000, Math.floor(updates.diamonds)));
    }
    if (typeof updates.selectedHero === 'string') {
      safeUpdates.selectedHero = updates.selectedHero.slice(0, 32);
    }
    if (typeof updates.selectedVehicle === 'string') {
      safeUpdates.selectedVehicle = updates.selectedVehicle.slice(0, 32);
    }
    if (typeof updates.selectedSkin === 'string') {
      safeUpdates.selectedSkin = updates.selectedSkin.slice(0, 32);
    }

    const result = await db
      .update(users)
      .set(safeUpdates)
      .where(eq(users.uid, uid))
      .returning();

    return result[0] ?? null;
  } catch (error) {
    console.error('Database query failed in updateUserProfile:', error);
    throw new Error('Failed to update player profile.', { cause: error });
  }
}

export async function saveProceduralWorld(
  userId: number,
  input: {
    seed: string;
    title: string;
    biome: string;
    roughness: number;
    structureDensity: number;
    loreSummary: string;
  }
) {
  try {
    const result = await db
      .insert(proceduralWorlds)
      .values({
        userId,
        seed: input.seed.slice(0, 64),
        title: input.title.slice(0, 120),
        biome: input.biome.slice(0, 32),
        roughness: Math.max(0.4, Math.min(2.2, Number(input.roughness) || 1.0)),
        structureDensity: Math.max(0.4, Math.min(2.0, Number(input.structureDensity) || 1.0)),
        loreSummary: input.loreSummary.slice(0, 2000),
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in saveProceduralWorld:', error);
    throw new Error('Failed to save procedural world.', { cause: error });
  }
}

export async function listProceduralWorlds(userId: number) {
  try {
    return await db
      .select()
      .from(proceduralWorlds)
      .where(eq(proceduralWorlds.userId, userId))
      .orderBy(desc(proceduralWorlds.createdAt))
      .limit(20);
  } catch (error) {
    console.error('Database query failed in listProceduralWorlds:', error);
    throw new Error('Failed to load procedural worlds.', { cause: error });
  }
}

export async function recordMatch(
  userId: number,
  input: {
    worldSeed: string;
    mode: string;
    heroId: string;
    vehicleId: string;
    kills: number;
    victory: boolean;
    xpEarned: number;
    durationSec: number;
    narrativeSummary: string;
  }
) {
  try {
    const result = await db
      .insert(matchRecords)
      .values({
        userId,
        worldSeed: input.worldSeed.slice(0, 64),
        mode: input.mode.slice(0, 24),
        heroId: input.heroId.slice(0, 32),
        vehicleId: input.vehicleId.slice(0, 32),
        kills: Math.max(0, Math.floor(input.kills || 0)),
        victory: Boolean(input.victory),
        xpEarned: Math.max(0, Math.floor(input.xpEarned || 0)),
        durationSec: Math.max(0, Math.floor(input.durationSec || 0)),
        narrativeSummary: (input.narrativeSummary || '').slice(0, 2000),
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in recordMatch:', error);
    throw new Error('Failed to save match telemetry.', { cause: error });
  }
}

export async function listMatchRecords(userId: number) {
  try {
    return await db
      .select()
      .from(matchRecords)
      .where(eq(matchRecords.userId, userId))
      .orderBy(desc(matchRecords.createdAt))
      .limit(25);
  } catch (error) {
    console.error('Database query failed in listMatchRecords:', error);
    throw new Error('Failed to load match history.', { cause: error });
  }
}

export async function logNarrative(
  userId: number,
  input: {
    worldSeed: string;
    modelUsed: string;
    category: string;
    prompt: string;
    responseText: string;
  }
) {
  try {
    const result = await db
      .insert(narrativeLogs)
      .values({
        userId,
        worldSeed: input.worldSeed.slice(0, 64),
        modelUsed: input.modelUsed.slice(0, 48),
        category: input.category.slice(0, 32),
        prompt: input.prompt.slice(0, 1500),
        responseText: input.responseText.slice(0, 4000),
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in logNarrative:', error);
    throw new Error('Failed to record narrative log.', { cause: error });
  }
}

export async function listNarrativeLogs(userId: number) {
  try {
    return await db
      .select()
      .from(narrativeLogs)
      .where(eq(narrativeLogs.userId, userId))
      .orderBy(desc(narrativeLogs.createdAt))
      .limit(30);
  } catch (error) {
    console.error('Database query failed in listNarrativeLogs:', error);
    throw new Error('Failed to fetch narrative logs.', { cause: error });
  }
}

export async function getAdminDatabaseStats() {
  const [userCountRow, matchCountRow, worldCountRow, recentUsers] = await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(matchRecords),
    db.select({ value: count() }).from(proceduralWorlds),
    db
      .select({
        id: users.id,
        callsign: users.callsign,
        level: users.level,
        gold: users.gold,
        diamonds: users.diamonds,
        selectedHero: users.selectedHero,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .orderBy(desc(users.updatedAt))
      .limit(8),
  ]);

  return {
    totalUsers: Number(userCountRow[0]?.value ?? 0),
    totalMatches: Number(matchCountRow[0]?.value ?? 0),
    totalWorlds: Number(worldCountRow[0]?.value ?? 0),
    recentUsers,
  };
}
