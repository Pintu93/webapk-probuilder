export type MissionMetric =
  | 'eliminations'
  | 'vehicle_meters'
  | 'loot_collected'
  | 'gloo_deployed'
  | 'weather_seconds'
  | 'crops_harvested'
  | 'headshots'
  | 'chests_opened'
  | 'vehicle_hits';

export interface DailyMissionDef {
  id: string;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  unitLabel: string;
  goldReward: number;
  xpReward: number;
}

export interface DailyMissionState extends DailyMissionDef {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

interface StoredMissionCycleRecord {
  cycleKey: string;
  progressById: Record<string, number>;
  claimedById: Record<string, boolean>;
}

const MISSIONS_STORAGE_KEY = 'cg_fire_missions_12h_v2';
export const MISSION_ROTATION_MS = 12 * 60 * 60 * 1000; // Auto-rotate every 12 hours
const MISSIONS_PER_CYCLE = 5;

export const MISSION_POOL: DailyMissionDef[] = [
  {
    id: 'm_elim_5',
    title: 'Combat Specialist',
    description: 'Eliminate 5 opponents in Battle Royale or Blitz',
    metric: 'eliminations',
    target: 5,
    unitLabel: 'kills',
    goldReward: 350,
    xpReward: 180,
  },
  {
    id: 'm_elim_8',
    title: 'Apex Hunter',
    description: 'Eliminate 8 combatants across any district',
    metric: 'eliminations',
    target: 8,
    unitLabel: 'kills',
    goldReward: 500,
    xpReward: 260,
  },
  {
    id: 'm_drive_3km',
    title: 'Convoy Raider',
    description: 'Travel 3km in any land, sea, rail, or flying vehicle',
    metric: 'vehicle_meters',
    target: 3000,
    unitLabel: 'km',
    goldReward: 340,
    xpReward: 185,
  },
  {
    id: 'm_drive_5km',
    title: 'Road & Sky Warrior',
    description: 'Travel 5km in vehicles, trains, or Alien UFO',
    metric: 'vehicle_meters',
    target: 5000,
    unitLabel: 'km',
    goldReward: 460,
    xpReward: 240,
  },
  {
    id: 'm_loot_10',
    title: 'Island Scavenger',
    description: 'Collect 10 ground loot items or supply crates',
    metric: 'loot_collected',
    target: 10,
    unitLabel: 'items',
    goldReward: 260,
    xpReward: 140,
  },
  {
    id: 'm_chests_3',
    title: 'Vault Breacher',
    description: 'Open 3 tier-based Loot Chests inside houses or buildings',
    metric: 'chests_opened',
    target: 3,
    unitLabel: 'chests',
    goldReward: 380,
    xpReward: 200,
  },
  {
    id: 'm_veh_hits_6',
    title: 'Armor Piercer',
    description: 'Land 6 hits on enemy or convoy vehicles',
    metric: 'vehicle_hits',
    target: 6,
    unitLabel: 'hits',
    goldReward: 330,
    xpReward: 175,
  },
  {
    id: 'm_gloo_3',
    title: 'Wall Tactician',
    description: 'Deploy 3 Gloo Walls for tactical cover',
    metric: 'gloo_deployed',
    target: 3,
    unitLabel: 'walls',
    goldReward: 240,
    xpReward: 130,
  },
  {
    id: 'm_weather_90',
    title: 'Storm Survivor',
    description: 'Survive 90s during dynamic Fog or Rain weather',
    metric: 'weather_seconds',
    target: 90,
    unitLabel: 'sec',
    goldReward: 300,
    xpReward: 160,
  },
  {
    id: 'm_harvest_5',
    title: 'Khet Harvester',
    description: 'Harvest 5 crops in Farmland Khet with tools or tractor',
    metric: 'crops_harvested',
    target: 5,
    unitLabel: 'crops',
    goldReward: 280,
    xpReward: 150,
  },
  {
    id: 'm_headshots_2',
    title: 'Precision Marksman',
    description: 'Land 2 fatal headshots on enemy combatants',
    metric: 'headshots',
    target: 2,
    unitLabel: 'HS',
    goldReward: 340,
    xpReward: 185,
  },
  {
    id: 'm_headshots_4',
    title: 'Sniper Elite',
    description: 'Land 4 fatal headshots using 2x/4x/8x optics',
    metric: 'headshots',
    target: 4,
    unitLabel: 'HS',
    goldReward: 480,
    xpReward: 250,
  },
];

export function getCurrentCycleIndex(nowMs = Date.now()): number {
  return Math.floor(nowMs / MISSION_ROTATION_MS);
}

export function getMissionCycleKey(nowMs = Date.now()): string {
  return `cycle_${getCurrentCycleIndex(nowMs)}`;
}

export function getMissionCycleRemainingMs(nowMs = Date.now()): number {
  const nextBoundary = (getCurrentCycleIndex(nowMs) + 1) * MISSION_ROTATION_MS;
  return Math.max(0, nextBoundary - nowMs);
}

export function formatMissionCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Deterministically picks 5 diverse missions for the active 12-hour cycle,
 * guaranteeing fresh missions every 12 hours without duplicate metrics.
 */
export function getActiveCycleMissions(nowMs = Date.now()): DailyMissionDef[] {
  const cycleIdx = getCurrentCycleIndex(nowMs);
  // Deterministic Fisher-Yates seeded by 12h cycle index
  const pool = [...MISSION_POOL];
  let seed = (cycleIdx * 2654435761) >>> 0;
  const nextRand = () => {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 3266489917) >>> 0;
    return seed / 4294967296;
  };
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const picked: DailyMissionDef[] = [];
  const usedMetrics = new Set<MissionMetric>();
  for (const m of pool) {
    if (picked.length >= MISSIONS_PER_CYCLE) break;
    if (usedMetrics.has(m.metric)) continue;
    usedMetrics.add(m.metric);
    picked.push(m);
  }
  return picked;
}

function readStoredRecord(nowMs = Date.now()): StoredMissionCycleRecord {
  const cycleKey = getMissionCycleKey(nowMs);
  try {
    const raw = localStorage.getItem(MISSIONS_STORAGE_KEY);
    if (!raw) {
      return { cycleKey, progressById: {}, claimedById: {} };
    }
    const parsed = JSON.parse(raw) as StoredMissionCycleRecord;
    if (parsed.cycleKey !== cycleKey) {
      return { cycleKey, progressById: {}, claimedById: {} };
    }
    return {
      cycleKey,
      progressById: parsed.progressById ?? {},
      claimedById: parsed.claimedById ?? {},
    };
  } catch {
    return { cycleKey, progressById: {}, claimedById: {} };
  }
}

function writeStoredRecord(rec: StoredMissionCycleRecord): void {
  try {
    localStorage.setItem(MISSIONS_STORAGE_KEY, JSON.stringify(rec));
  } catch {
    // Non-fatal in private browsing
  }
}

export function loadDailyMissions(nowMs = Date.now()): DailyMissionState[] {
  const rec = readStoredRecord(nowMs);
  const activeDefs = getActiveCycleMissions(nowMs);
  return activeDefs.map((m) => {
    const rawProg = Number(rec.progressById[m.id] || 0);
    const progress = Math.min(m.target, Math.max(0, rawProg));
    return {
      ...m,
      progress,
      completed: progress >= m.target,
      claimed: Boolean(rec.claimedById[m.id]),
    };
  });
}

export function recordMissionMetric(
  metric: MissionMetric,
  delta: number
): { missions: DailyMissionState[]; newlyCompleted: DailyMissionDef[] } {
  const nowMs = Date.now();
  if (delta <= 0) {
    return { missions: loadDailyMissions(nowMs), newlyCompleted: [] };
  }
  const rec = readStoredRecord(nowMs);
  const activeDefs = getActiveCycleMissions(nowMs);
  const newlyCompleted: DailyMissionDef[] = [];

  for (const m of activeDefs) {
    if (m.metric !== metric) continue;
    const prev = Number(rec.progressById[m.id] || 0);
    const next = Math.min(m.target, prev + delta);
    rec.progressById[m.id] = next;
    if (prev < m.target && next >= m.target) {
      newlyCompleted.push(m);
    }
  }

  writeStoredRecord(rec);
  return { missions: loadDailyMissions(nowMs), newlyCompleted };
}

export function claimDailyMission(
  missionId: string
): { missions: DailyMissionState[]; goldEarned: number; xpEarned: number; claimedTitle: string | null } {
  const nowMs = Date.now();
  const rec = readStoredRecord(nowMs);
  const activeDefs = getActiveCycleMissions(nowMs);
  const def = activeDefs.find((m) => m.id === missionId);
  if (!def) {
    return { missions: loadDailyMissions(nowMs), goldEarned: 0, xpEarned: 0, claimedTitle: null };
  }
  const prog = Number(rec.progressById[def.id] || 0);
  if (prog < def.target || rec.claimedById[def.id]) {
    return { missions: loadDailyMissions(nowMs), goldEarned: 0, xpEarned: 0, claimedTitle: null };
  }
  rec.claimedById[def.id] = true;
  writeStoredRecord(rec);
  return {
    missions: loadDailyMissions(nowMs),
    goldEarned: def.goldReward,
    xpEarned: def.xpReward,
    claimedTitle: def.title,
  };
}

export function formatMissionProgress(m: DailyMissionState): string {
  if (m.metric === 'vehicle_meters') {
    const curKm = (m.progress / 1000).toFixed(2);
    const tgtKm = (m.target / 1000).toFixed(1);
    return `${curKm} / ${tgtKm} km`;
  }
  return `${Math.floor(m.progress)} / ${m.target} ${m.unitLabel}`;
}
