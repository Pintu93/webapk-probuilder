import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';

export const ALLOWED_HEROES = [
  'cyber_frost',
  'royal_dj',
  'blue_phantom',
  'crimson_ember',
  'vanguard_recon',
  'aero_bot',
  'alien_nova',
  'crimson_titan',
  'maya_mechanic',
  'sakura_rose',
  'blossom_valkyrie',
  'ribbon_nova',
] as const;
export const ALLOWED_VEHICLES = [
  'harvester',
  'backhoe',
  'tractor',
  'dumper',
  'train',
  'firetruck',
  'carbon_v12',
  'aero_p1',
  'concept_gt',
  'airplane',
  'helicopter',
  'bus',
  'magic_broom',
  'magic_carpet',
  'ufo_saucer',
  'boat',
] as const;
export const ALLOWED_SKINS = ['dragon_gold', 'matte', 'cyber_neon', 'crimson_fury'] as const;
export const ALLOWED_BIOMES = ['canyon_gold', 'monsoon_lush', 'ember_dusk', 'night_ops'] as const;
export const ALLOWED_MAP_IDS = [
  'shipwreck_canyon',
  'factory',
  'mill',
  'clock_tower',
  'rim_nam',
  'flooded_depot',
  'peak_manor',
  'power_plant',
  'coastal_base',
] as const;
export const ALLOWED_MODES = ['BR', 'BLITZ', 'OPENWORLD'] as const;

export type HeroId = (typeof ALLOWED_HEROES)[number];
export type VehicleId = (typeof ALLOWED_VEHICLES)[number];
export type SkinId = (typeof ALLOWED_SKINS)[number];
export type BiomeId = (typeof ALLOWED_BIOMES)[number];
export type StoredMapId = (typeof ALLOWED_MAP_IDS)[number];
export type StoredGameMode = (typeof ALLOWED_MODES)[number];

export interface PlayerProfileDoc {
  uid: string;
  playerId?: string;
  callsign: string;
  clan?: string;
  level: number;
  xp: number;
  gold: number;
  diamonds: number;
  selectedHero: HeroId;
  selectedVehicle: VehicleId;
  selectedSkin: SkinId;
  worldSeed: string;
  biome: BiomeId;
}

const PERMANENT_PLAYER_ID_KEY = 'cg_fire_permanent_player_id_v1';

/**
 * Generates or retrieves an immutable permanent Player ID (e.g. CGF-48291736).
 * For signed-in accounts, derives a stable permanent ID from uid if none is stored yet.
 */
export function getOrCreatePermanentPlayerId(uid?: string | null): string {
  const storageKey = uid ? `${PERMANENT_PLAYER_ID_KEY}_${uid}` : PERMANENT_PLAYER_ID_KEY;
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing && /^CGF-\d{8}$/.test(existing)) {
      return existing;
    }
  } catch {
    // Ignore storage errors
  }

  let digits = '';
  if (uid) {
    let h = 2166136261;
    for (let i = 0; i < uid.length; i++) {
      h ^= uid.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const num = (Math.abs(h >>> 0) % 90000000) + 10000000;
    digits = String(num);
  } else {
    const rand = Math.floor(10000000 + Math.random() * 90000000);
    digits = String(rand);
  }
  const permanentId = `CGF-${digits}`;
  try {
    localStorage.setItem(storageKey, permanentId);
  } catch {
    // Ignore storage errors
  }
  return permanentId;
}

export interface ChronicleDoc {
  id: string;
  uid: string;
  worldSeed: string;
  sector: string;
  category: 'dispatch' | 'strategy' | 'choice' | 'match';
  headline: string;
  body: string;
  createdAt?: unknown;
}

export interface MatchRecordDoc {
  id: string;
  uid: string;
  mapId: StoredMapId;
  mapName: string;
  mode: StoredGameMode;
  kills: number;
  deaths: number;
  victory: boolean;
  damageDealt: number;
  durationSec: number;
  xpEarned: number;
  createdAt?: unknown;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeCallsign(raw: string): string {
  const clean = raw.trim().slice(0, 32);
  return clean.length > 0 ? clean : 'CG_COMMANDER';
}

export function sanitizeClan(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/\s+/g, ' ').slice(0, 24).toUpperCase();
}

function sanitizeSeed(raw: string): string {
  const clean = raw.trim().slice(0, 64);
  return clean.length > 0 ? clean : 'CG-ALPHA-01';
}

export async function ensureFirestoreProfile(
  uid: string,
  initial: Omit<PlayerProfileDoc, 'uid'>
): Promise<PlayerProfileDoc | null> {
  if (!VALID_ID_REGEX.test(uid)) return null;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const stablePlayerId = initial.playerId && /^CGF-\d{8}$/.test(initial.playerId)
    ? initial.playerId
    : getOrCreatePermanentPlayerId(uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as PlayerProfileDoc;
      return {
        ...data,
        playerId: data.playerId || stablePlayerId,
      };
    }

    const payload = {
      uid,
      playerId: stablePlayerId,
      callsign: sanitizeCallsign(initial.callsign),
      clan: sanitizeClan(initial.clan),
      level: Math.max(0, Math.min(999, Math.floor(initial.level))),
      xp: Math.max(0, Math.min(1000000, Math.floor(initial.xp))),
      gold: Math.max(0, Math.min(10000000, Math.floor(initial.gold))),
      diamonds: Math.max(0, Math.min(10000000, Math.floor(initial.diamonds))),
      selectedHero: ALLOWED_HEROES.includes(initial.selectedHero) ? initial.selectedHero : 'cyber_frost',
      selectedVehicle: ALLOWED_VEHICLES.includes(initial.selectedVehicle) ? initial.selectedVehicle : 'harvester',
      selectedSkin: ALLOWED_SKINS.includes(initial.selectedSkin) ? initial.selectedSkin : 'dragon_gold',
      worldSeed: sanitizeSeed(initial.worldSeed),
      biome: ALLOWED_BIOMES.includes(initial.biome) ? initial.biome : 'canyon_gold',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    return { ...initial, uid, playerId: stablePlayerId, clan: payload.clan };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncFirestoreProfile(
  uid: string,
  profile: Omit<PlayerProfileDoc, 'uid' | 'playerId'>
): Promise<void> {
  if (!VALID_ID_REGEX.test(uid)) return;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    await updateDoc(ref, {
      callsign: sanitizeCallsign(profile.callsign),
      clan: sanitizeClan(profile.clan),
      level: Math.max(0, Math.min(999, Math.floor(profile.level))),
      xp: Math.max(0, Math.min(1000000, Math.floor(profile.xp))),
      gold: Math.max(0, Math.min(10000000, Math.floor(profile.gold))),
      diamonds: Math.max(0, Math.min(10000000, Math.floor(profile.diamonds))),
      selectedHero: ALLOWED_HEROES.includes(profile.selectedHero) ? profile.selectedHero : 'cyber_frost',
      selectedVehicle: ALLOWED_VEHICLES.includes(profile.selectedVehicle) ? profile.selectedVehicle : 'harvester',
      selectedSkin: ALLOWED_SKINS.includes(profile.selectedSkin) ? profile.selectedSkin : 'dragon_gold',
      worldSeed: sanitizeSeed(profile.worldSeed),
      biome: ALLOWED_BIOMES.includes(profile.biome) ? profile.biome : 'canyon_gold',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addFirestoreChronicle(
  uid: string,
  entry: {
    worldSeed: string;
    sector: string;
    category: 'dispatch' | 'strategy' | 'choice' | 'match';
    headline: string;
    body: string;
  }
): Promise<void> {
  if (!VALID_ID_REGEX.test(uid)) return;
  const chronicleId = `chr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/chronicles/${chronicleId}`;
  const ref = doc(db, 'users', uid, 'chronicles', chronicleId);

  try {
    await setDoc(ref, {
      uid,
      worldSeed: sanitizeSeed(entry.worldSeed),
      sector: (entry.sector.trim() || 'CANYON VALLEY').slice(0, 48),
      category: entry.category,
      headline: (entry.headline.trim() || 'FIELD DISPATCH').slice(0, 140),
      body: (entry.body.trim() || 'Transmission logged.').slice(0, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeChronicles(
  uid: string,
  onData: (entries: ChronicleDoc[]) => void
): Unsubscribe {
  const path = `users/${uid}/chronicles`;
  const q = query(
    collection(db, 'users', uid, 'chronicles'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(20)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ChronicleDoc[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChronicleDoc, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addFirestoreMatchRecord(
  uid: string,
  record: {
    mapId: string;
    mapName: string;
    mode: string;
    kills: number;
    deaths: number;
    victory: boolean;
    damageDealt: number;
    durationSec: number;
    xpEarned: number;
  }
): Promise<void> {
  if (!VALID_ID_REGEX.test(uid)) return;
  const matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/matches/${matchId}`;
  const ref = doc(db, 'users', uid, 'matches', matchId);

  const safeMapId: StoredMapId = ALLOWED_MAP_IDS.includes(record.mapId as StoredMapId)
    ? (record.mapId as StoredMapId)
    : 'clock_tower';
  const safeMode: StoredGameMode = ALLOWED_MODES.includes(record.mode as StoredGameMode)
    ? (record.mode as StoredGameMode)
    : 'BR';

  try {
    await setDoc(ref, {
      uid,
      mapId: safeMapId,
      mapName: (record.mapName.trim() || 'CLOCK TOWER').slice(0, 48),
      mode: safeMode,
      kills: Math.max(0, Math.min(100, Math.floor(record.kills))),
      deaths: record.deaths > 0 ? 1 : 0,
      victory: Boolean(record.victory),
      damageDealt: Math.max(0, Math.min(50000, Math.floor(record.damageDealt))),
      durationSec: Math.max(1, Math.min(86400, Math.floor(record.durationSec))),
      xpEarned: Math.max(0, Math.min(100000, Math.floor(record.xpEarned))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMatchHistory(
  uid: string,
  onData: (records: MatchRecordDoc[]) => void,
  onError?: () => void
): Unsubscribe {
  const path = `users/${uid}/matches`;
  const q = query(
    collection(db, 'users', uid, 'matches'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(30)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: MatchRecordDoc[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MatchRecordDoc, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      onError?.();
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// =========================================================================
// PUBLIC PRESENCE DIRECTORY & FRIENDS SYSTEM (PII-ISOLATED)
// =========================================================================

export type OperatorStatusText = 'IN LOBBY' | 'IN MATCH' | 'OFFLINE';

export interface DirectoryProfileDoc {
  uid: string;
  playerId: string;
  callsign: string;
  clan?: string;
  level: number;
  selectedHero: HeroId;
  online: boolean;
  statusText: OperatorStatusText;
  lastSeenAt?: unknown;
  createdAt?: unknown;
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export interface FriendRequestDoc {
  id: string;
  senderUid: string;
  senderPlayerId: string;
  senderCallsign: string;
  receiverUid: string;
  receiverPlayerId: string;
  receiverCallsign: string;
  status: FriendRequestStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FriendDoc {
  id: string;
  uid: string;
  friendPlayerId: string;
  friendUid: string;
  friendCallsign: string;
  requestId: string;
  addedAt?: unknown;
}

export interface FriendWithPresence extends FriendDoc {
  liveCallsign: string;
  clan: string;
  level: number;
  selectedHero: HeroId;
  online: boolean;
  statusText: OperatorStatusText;
  lastSeenMs: number | null;
}

const VALID_PLAYER_ID_REGEX = /^CGF-[A-Z0-9]{4,20}$/;

export function normalizePlayerIdInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function timestampToMs(ts: unknown): number | null {
  if (!ts) return null;
  if (typeof ts === 'object' && ts !== null) {
    const maybe = ts as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === 'function') return maybe.toMillis();
    if (typeof maybe.seconds === 'number') return maybe.seconds * 1000;
  }
  return null;
}

export function computePresenceOnline(
  dir: Partial<DirectoryProfileDoc> | undefined,
  nowMs = Date.now()
): { online: boolean; statusText: OperatorStatusText; lastSeenMs: number | null } {
  const lastSeenMs = timestampToMs(dir?.lastSeenAt);
  const rawOnline = Boolean(dir?.online);
  const fresh = lastSeenMs === null ? rawOnline : nowMs - lastSeenMs < 130_000;
  const isOnline = rawOnline && fresh;
  const statusText: OperatorStatusText = isOnline
    ? dir?.statusText === 'IN MATCH'
      ? 'IN MATCH'
      : 'IN LOBBY'
    : 'OFFLINE';
  return { online: isOnline, statusText, lastSeenMs };
}

export async function syncDirectoryPresence(
  uid: string,
  input: {
    playerId: string;
    callsign: string;
    clan?: string;
    level: number;
    selectedHero: HeroId;
    online: boolean;
    statusText: OperatorStatusText;
  }
): Promise<void> {
  const safePlayerId = normalizePlayerIdInput(input.playerId);
  if (!VALID_ID_REGEX.test(uid) || !VALID_PLAYER_ID_REGEX.test(safePlayerId)) return;

  const path = `directory/${safePlayerId}`;
  const ref = doc(db, 'directory', safePlayerId);
  const safeHero: HeroId = ALLOWED_HEROES.includes(input.selectedHero) ? input.selectedHero : 'cyber_frost';
  const safeCallsign = sanitizeCallsign(input.callsign);
  const safeClan = sanitizeClan(input.clan);
  const safeLevel = Math.max(0, Math.min(999, Math.floor(input.level)));
  const safeStatus: OperatorStatusText = input.online
    ? input.statusText === 'IN MATCH'
      ? 'IN MATCH'
      : 'IN LOBBY'
    : 'OFFLINE';

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        playerId: safePlayerId,
        callsign: safeCallsign,
        clan: safeClan,
        level: safeLevel,
        selectedHero: safeHero,
        online: Boolean(input.online),
        statusText: safeStatus,
        lastSeenAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
      return;
    }
    const existing = snap.data() as DirectoryProfileDoc;
    if (existing.uid !== uid) return;

    await updateDoc(ref, {
      callsign: safeCallsign,
      clan: safeClan,
      level: safeLevel,
      selectedHero: safeHero,
      online: Boolean(input.online),
      statusText: safeStatus,
      lastSeenAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface DirectorySearchResult {
  uid: string;
  playerId: string;
  callsign: string;
  clan: string;
  level: number;
  selectedHero: HeroId;
  online: boolean;
  statusText: OperatorStatusText;
  lastSeenMs: number | null;
}

export async function searchDirectoryPlayers(
  uid: string,
  selfPlayerId: string,
  rawQuery: string
): Promise<DirectorySearchResult[]> {
  if (!VALID_ID_REGEX.test(uid)) {
    throw new Error('Sign in with Google to search for operators.');
  }
  const trimmed = rawQuery.trim().slice(0, 32);
  if (!trimmed) return [];

  const safeSelfId = normalizePlayerIdInput(selfPlayerId);
  const normalizedId = normalizePlayerIdInput(trimmed);
  const qLower = trimmed.toLowerCase();
  const qUpper = trimmed.toUpperCase();
  const foundMap = new Map<string, DirectoryProfileDoc>();

  const queries = [
    getDocs(
      query(
        collection(db, 'directory'),
        where('callsign', '>=', qUpper),
        where('callsign', '<=', `${qUpper}\uf8ff`),
        limit(15)
      )
    ),
    getDocs(
      query(collection(db, 'directory'), orderBy('lastSeenAt', 'desc'), limit(50))
    ),
  ];

  if (normalizedId.startsWith('CGF')) {
    queries.push(
      getDocs(
        query(
          collection(db, 'directory'),
          where('playerId', '>=', normalizedId),
          where('playerId', '<=', `${normalizedId}\uf8ff`),
          limit(15)
        )
      )
    );
  }

  try {
    if (VALID_PLAYER_ID_REGEX.test(normalizedId)) {
      const exactSnap = await getDoc(doc(db, 'directory', normalizedId));
      if (exactSnap.exists()) {
        const d = exactSnap.data() as DirectoryProfileDoc;
        foundMap.set(d.playerId, d);
      }
    }

    const snapshots = await Promise.all(queries);
    for (const snap of snapshots) {
      for (const docSnap of snap.docs) {
        const d = docSnap.data() as DirectoryProfileDoc;
        if (d && d.playerId && !foundMap.has(d.playerId)) {
          foundMap.set(d.playerId, d);
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'directory');
  }

  const nowMs = Date.now();
  const results: DirectorySearchResult[] = [];

  for (const d of foundMap.values()) {
    if (d.uid === uid || d.playerId === safeSelfId) continue;
    const callsignMatch = d.callsign.toLowerCase().includes(qLower);
    const idMatch = d.playerId.toLowerCase().includes(qLower);
    const clanMatch = Boolean(d.clan && d.clan.toLowerCase().includes(qLower));
    if (!callsignMatch && !idMatch && !clanMatch) continue;

    const presence = computePresenceOnline(d, nowMs);
    results.push({
      uid: d.uid,
      playerId: d.playerId,
      callsign: d.callsign,
      clan: sanitizeClan(d.clan),
      level: d.level ?? 1,
      selectedHero: ALLOWED_HEROES.includes(d.selectedHero) ? d.selectedHero : 'cyber_frost',
      online: presence.online,
      statusText: presence.statusText,
      lastSeenMs: presence.lastSeenMs,
    });
  }

  const rankScore = (r: DirectorySearchResult): number => {
    const cLower = r.callsign.toLowerCase();
    const pLower = r.playerId.toLowerCase();
    if (pLower === qLower || cLower === qLower) return 0;
    if (pLower.startsWith(qLower) || cLower.startsWith(qLower)) return 1;
    return 2;
  };

  results.sort((a, b) => {
    const scoreDiff = rankScore(a) - rankScore(b);
    if (scoreDiff !== 0) return scoreDiff;
    if (a.online !== b.online) return a.online ? -1 : 1;
    return a.callsign.localeCompare(b.callsign);
  });

  return results.slice(0, 20);
}

export async function sendFriendRequestByPlayerId(
  uid: string,
  selfPlayerId: string,
  selfCallsign: string,
  rawTargetPlayerId: string
): Promise<DirectoryProfileDoc> {
  if (!VALID_ID_REGEX.test(uid)) {
    throw new Error('Sign in with Google to send friend requests.');
  }
  const safeSelfId = normalizePlayerIdInput(selfPlayerId);
  const targetId = normalizePlayerIdInput(rawTargetPlayerId);
  if (!VALID_PLAYER_ID_REGEX.test(targetId)) {
    throw new Error('Enter a valid Permanent Player ID (e.g. CGF-48291736).');
  }
  if (targetId === safeSelfId) {
    throw new Error('You cannot send a friend request to yourself.');
  }

  // 1. Check if already in friends list
  const existingFriendRef = doc(db, 'users', uid, 'friends', targetId);
  try {
    const existingFriend = await getDoc(existingFriendRef);
    if (existingFriend.exists()) {
      throw new Error(`${targetId} is already in your friends list.`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('already in your friends list')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `users/${uid}/friends/${targetId}`);
  }

  // 2. Look up target operator in PII-free directory
  const dirPath = `directory/${targetId}`;
  const dirRef = doc(db, 'directory', targetId);
  let dirSnap;
  try {
    dirSnap = await getDoc(dirRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, dirPath);
  }

  if (!dirSnap.exists()) {
    throw new Error('Player ID not found. Make sure they signed in online at least once.');
  }
  const dirData = dirSnap.data() as DirectoryProfileDoc;

  // 3. Check if receiver already sent us a pending request
  const reverseReqId = `${targetId}__${safeSelfId}`;
  const reverseRef = doc(db, 'friendRequests', reverseReqId);
  try {
    const revSnap = await getDoc(reverseRef);
    if (revSnap.exists()) {
      const revData = revSnap.data() as Omit<FriendRequestDoc, 'id'>;
      if (revData.status === 'pending') {
        throw new Error(`${dirData.callsign} already sent you a friend request! Accept it under Pending Requests.`);
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('already sent you')) {
      throw error;
    }
    // Ignore read error when reverse doc doesn't exist
  }

  // 4. Create (or replace stale declined/unfriended) outgoing pending request
  const requestId = `${safeSelfId}__${targetId}`;
  const reqPath = `friendRequests/${requestId}`;
  const reqRef = doc(db, 'friendRequests', requestId);
  try {
    const existingReq = await getDoc(reqRef);
    if (existingReq.exists()) {
      const prev = existingReq.data() as Omit<FriendRequestDoc, 'id'>;
      if (prev.status === 'pending') {
        throw new Error(`Friend request to ${dirData.callsign} (${targetId}) is already pending.`);
      }
      await deleteDoc(reqRef);
    }

    await setDoc(reqRef, {
      senderUid: uid,
      senderPlayerId: safeSelfId,
      senderCallsign: sanitizeCallsign(selfCallsign),
      receiverUid: dirData.uid,
      receiverPlayerId: targetId,
      receiverCallsign: sanitizeCallsign(dirData.callsign),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already pending')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, reqPath);
  }

  return dirData;
}

export async function acceptFriendRequest(uid: string, req: FriendRequestDoc): Promise<void> {
  if (!VALID_ID_REGEX.test(uid) || req.receiverUid !== uid) {
    throw new Error('Only the receiver can accept this friend request.');
  }

  const batch = writeBatch(db);
  const reqRef = doc(db, 'friendRequests', req.id);
  const receiverFriendRef = doc(db, 'users', uid, 'friends', req.senderPlayerId);
  const senderFriendRef = doc(db, 'users', req.senderUid, 'friends', req.receiverPlayerId);

  batch.update(reqRef, {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  });
  batch.set(receiverFriendRef, {
    uid,
    friendPlayerId: req.senderPlayerId,
    friendUid: req.senderUid,
    friendCallsign: sanitizeCallsign(req.senderCallsign),
    requestId: req.id,
    addedAt: serverTimestamp(),
  });
  batch.set(senderFriendRef, {
    uid: req.senderUid,
    friendPlayerId: req.receiverPlayerId,
    friendUid: uid,
    friendCallsign: sanitizeCallsign(req.receiverCallsign),
    requestId: req.id,
    addedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `friendRequests/${req.id}`);
  }
}

export async function declineFriendRequest(uid: string, req: FriendRequestDoc): Promise<void> {
  if (!VALID_ID_REGEX.test(uid) || req.receiverUid !== uid) return;
  const path = `friendRequests/${req.id}`;
  const reqRef = doc(db, 'friendRequests', req.id);
  try {
    await updateDoc(reqRef, {
      status: 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelFriendRequest(reqId: string): Promise<void> {
  if (!VALID_ID_REGEX.test(reqId)) return;
  const path = `friendRequests/${reqId}`;
  const reqRef = doc(db, 'friendRequests', reqId);
  try {
    await deleteDoc(reqRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function removeFriend(
  uid: string,
  selfPlayerId: string,
  friend: Pick<FriendWithPresence, 'friendPlayerId' | 'friendUid'>
): Promise<void> {
  const safeFriendId = normalizePlayerIdInput(friend.friendPlayerId);
  const safeSelfId = normalizePlayerIdInput(selfPlayerId);
  if (!VALID_ID_REGEX.test(uid) || !VALID_PLAYER_ID_REGEX.test(safeFriendId)) return;

  const selfFriendPath = `users/${uid}/friends/${safeFriendId}`;
  const selfFriendRef = doc(db, 'users', uid, 'friends', safeFriendId);
  try {
    await deleteDoc(selfFriendRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, selfFriendPath);
  }

  // Clean up reciprocal edge on the other user's friends subcollection if present
  if (VALID_ID_REGEX.test(friend.friendUid) && VALID_PLAYER_ID_REGEX.test(safeSelfId)) {
    try {
      const otherRef = doc(db, 'users', friend.friendUid, 'friends', safeSelfId);
      await deleteDoc(otherRef);
    } catch {
      // Non-fatal cleanup
    }
  }
}

export function subscribeFriendRequests(
  uid: string,
  onData: (state: { incoming: FriendRequestDoc[]; outgoing: FriendRequestDoc[] }) => void,
  onError?: () => void
): Unsubscribe {
  const incomingQ = query(collection(db, 'friendRequests'), where('receiverUid', '==', uid), limit(50));
  const outgoingQ = query(collection(db, 'friendRequests'), where('senderUid', '==', uid), limit(50));

  let incomingList: FriendRequestDoc[] = [];
  let outgoingList: FriendRequestDoc[] = [];

  const emit = () => {
    const sortByCreated = (a: FriendRequestDoc, b: FriendRequestDoc) =>
      (timestampToMs(b.createdAt) ?? 0) - (timestampToMs(a.createdAt) ?? 0);
    onData({
      incoming: [...incomingList].sort(sortByCreated),
      outgoing: [...outgoingList].sort(sortByCreated),
    });
  };

  const unsubIn = onSnapshot(
    incomingQ,
    (snap) => {
      incomingList = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }))
        .filter((r) => r.status === 'pending');
      emit();
    },
    (error) => {
      onError?.();
      handleFirestoreError(error, OperationType.LIST, 'friendRequests');
    }
  );

  const unsubOut = onSnapshot(
    outgoingQ,
    (snap) => {
      outgoingList = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }))
        .filter((r) => r.status === 'pending');
      emit();
    },
    (error) => {
      onError?.();
      handleFirestoreError(error, OperationType.LIST, 'friendRequests');
    }
  );

  return () => {
    unsubIn();
    unsubOut();
  };
}

export function subscribeFriendsWithPresence(
  uid: string,
  onData: (friends: FriendWithPresence[]) => void,
  onError?: () => void
): Unsubscribe {
  const path = `users/${uid}/friends`;
  const q = query(collection(db, 'users', uid, 'friends'), where('uid', '==', uid), limit(50));

  let friendDocs: FriendDoc[] = [];
  const dirDataMap = new Map<string, DirectoryProfileDoc>();
  const dirUnsubs = new Map<string, Unsubscribe>();

  const emit = () => {
    const now = Date.now();
    const merged: FriendWithPresence[] = friendDocs.map((f) => {
      const dir = dirDataMap.get(f.friendPlayerId);
      const presence = computePresenceOnline(dir, now);
      return {
        ...f,
        liveCallsign: dir?.callsign || f.friendCallsign,
        clan: sanitizeClan(dir?.clan),
        level: dir?.level ?? 1,
        selectedHero: dir?.selectedHero && ALLOWED_HEROES.includes(dir.selectedHero) ? dir.selectedHero : 'cyber_frost',
        online: presence.online,
        statusText: presence.statusText,
        lastSeenMs: presence.lastSeenMs,
      };
    });
    merged.sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return a.liveCallsign.localeCompare(b.liveCallsign);
    });
    onData(merged);
  };

  const unsubFriends = onSnapshot(
    q,
    (snapshot) => {
      friendDocs = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FriendDoc, 'id'>),
      }));

      const activeIds = new Set(friendDocs.map((f) => f.friendPlayerId));

      for (const [fid, unsub] of dirUnsubs.entries()) {
        if (!activeIds.has(fid)) {
          unsub();
          dirUnsubs.delete(fid);
          dirDataMap.delete(fid);
        }
      }

      for (const f of friendDocs) {
        if (!dirUnsubs.has(f.friendPlayerId)) {
          const fId = f.friendPlayerId;
          const dirUnsub = onSnapshot(
            doc(db, 'directory', fId),
            (dirSnap) => {
              if (dirSnap.exists()) {
                dirDataMap.set(fId, dirSnap.data() as DirectoryProfileDoc);
              } else {
                dirDataMap.delete(fId);
              }
              emit();
            },
            () => {
              dirDataMap.delete(fId);
              emit();
            }
          );
          dirUnsubs.set(fId, dirUnsub);
        }
      }

      emit();
    },
    (error) => {
      onError?.();
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  const freshnessTimer = window.setInterval(emit, 15_000);

  return () => {
    window.clearInterval(freshnessTimer);
    unsubFriends();
    for (const unsub of dirUnsubs.values()) {
      unsub();
    }
    dirUnsubs.clear();
    dirDataMap.clear();
  };
}

