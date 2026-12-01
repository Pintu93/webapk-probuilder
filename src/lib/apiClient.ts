export interface SqlWorldRow {
  id: number;
  seed: string;
  title: string;
  biome: string;
  roughness: number;
  structureDensity: number;
  loreSummary: string;
  createdAt: string;
}

export interface SqlMatchRow {
  id: number;
  worldSeed: string;
  mode: string;
  heroId: string;
  vehicleId: string;
  kills: number;
  victory: boolean;
  xpEarned: number;
  durationSec: number;
  narrativeSummary: string;
  createdAt: string;
}

export interface SqlNarrativeRow {
  id: number;
  worldSeed: string;
  modelUsed: string;
  category: string;
  prompt: string;
  responseText: string;
  createdAt: string;
}

export interface FastNarrativeDispatch {
  headline: string;
  transmission: string;
  objective: string;
  faction: string;
  choices: Array<{
    id: string;
    label: string;
    effectType: 'weather_storm' | 'weather_clear' | 'supply_drop' | 'zone_stabilize' | 'morale_heal';
    outcomeHint: string;
  }>;
}

export interface StrategicArchitectOutput {
  title: string;
  strategicBrief: string;
  campaignArc: string[];
  worldBlueprint: {
    seed: string;
    biome: 'canyon_gold' | 'monsoon_lush' | 'ember_dusk' | 'night_ops';
    roughness: number;
    structureDensity: number;
    loreSummary: string;
  };
}

async function apiFetch<T>(url: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const apiClient = {
  syncSqlProfile: (token: string, callsign?: string) =>
    apiFetch<{
      user: {
        id: number;
        uid: string;
        email: string;
        callsign: string;
        level: number;
        xp: number;
        gold: number;
        diamonds: number;
        selectedHero: string;
        selectedVehicle: string;
        selectedSkin: string;
      };
      worlds: SqlWorldRow[];
      matches: SqlMatchRow[];
      logs: SqlNarrativeRow[];
    }>('/api/profile/sync', { method: 'POST', body: JSON.stringify({ callsign }) }, token),

  updateSqlProfile: (token: string, updates: Record<string, unknown>) =>
    apiFetch<{ user: unknown }>('/api/profile', { method: 'PATCH', body: JSON.stringify(updates) }, token),

  saveSqlWorld: (
    token: string,
    payload: {
      seed: string;
      title: string;
      biome: string;
      roughness: number;
      structureDensity: number;
      loreSummary: string;
    }
  ) => apiFetch<{ world: SqlWorldRow }>('/api/worlds', { method: 'POST', body: JSON.stringify(payload) }, token),

  recordSqlMatch: (
    token: string,
    payload: {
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
  ) => apiFetch<{ match: SqlMatchRow }>('/api/matches', { method: 'POST', body: JSON.stringify(payload) }, token),

  requestFastDispatch: (
    payload: {
      worldSeed: string;
      biome: string;
      sector: string;
      heroName: string;
      vehicleName: string;
      eventType: string;
      kills: number;
      hp: number;
      aliveCount: number;
      playerPrompt?: string;
    },
    token?: string | null
  ) =>
    apiFetch<{ dispatch: FastNarrativeDispatch; model: string }>(
      '/api/ai/narrative-dispatch',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  requestStrategicArchitect: (
    payload: {
      query: string;
      currentSeed: string;
      currentBiome: string;
      heroName: string;
      vehicleName: string;
    },
    token?: string | null
  ) =>
    apiFetch<{ result: StrategicArchitectOutput; model: string; thinkingLevel: string }>(
      '/api/ai/strategic-architect',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  generateImage: (payload: {
    prompt: string;
    imageSize: '1K' | '2K' | '4K';
    aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
  }) =>
    apiFetch<{
      imageDataUrl: string;
      mimeType: string;
      base64: string;
      caption: string;
      model: string;
      imageSize: string;
    }>('/api/ai/generate-image', { method: 'POST', body: JSON.stringify(payload) }),

  animateVideo: (payload: {
    base64Image: string;
    mimeType: string;
    prompt: string;
    aspectRatio: '16:9' | '9:16';
  }) =>
    apiFetch<{ videoDataUrl: string; mimeType: string; model: string; aspectRatio: string }>(
      '/api/ai/animate-video',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  uploadDeathReplay: (
    payload: {
      worldSeed: string;
      mapId: string;
      biome: string;
      mode: string;
      sector: string;
      cause: string;
      isHeadshot: boolean;
      playerCallsign: string;
      playerHeroId: string;
      playerWeaponName: string;
      attackerId: number | null;
      attackerName: string;
      attackerHeroId: string;
      attackerWeaponName: string;
      durationSec: number;
      frames: Array<{
        t: number;
        px: number;
        py: number;
        pz: number;
        pyaw: number;
        ppitch: number;
        pHp: number;
        pCrouch: boolean;
        pInVehicle: boolean;
        ax: number;
        ay: number;
        az: number;
        ayaw: number;
        aHp: number;
        aCrouch: boolean;
        fired: boolean;
        hitPlayer: boolean;
      }>;
    },
    sessionId: string,
    token?: string | null
  ) =>
    apiFetch<{ replayId: string; recordedAt: number; durationSec: number; frameCount: number }>(
      '/api/replay/death',
      {
        method: 'POST',
        headers: { 'x-session-id': sessionId },
        body: JSON.stringify(payload),
      },
      token
    ),

  fetchDeathReplay: (replayId: string, sessionId: string, token?: string | null) =>
    apiFetch<{
      clip: {
        replayId: string;
        recordedAt: number;
        worldSeed: string;
        mapId: string;
        biome: string;
        mode: string;
        sector: string;
        cause: string;
        isHeadshot: boolean;
        playerCallsign: string;
        playerHeroId: string;
        playerWeaponName: string;
        attackerId: number | null;
        attackerName: string;
        attackerHeroId: string;
        attackerWeaponName: string;
        durationSec: number;
        frames: Array<{
          t: number;
          px: number;
          py: number;
          pz: number;
          pyaw: number;
          ppitch: number;
          pHp: number;
          pCrouch: boolean;
          pInVehicle: boolean;
          ax: number;
          ay: number;
          az: number;
          ayaw: number;
          aHp: number;
          aCrouch: boolean;
          fired: boolean;
          hitPlayer: boolean;
        }>;
      };
    }>(
      `/api/replay/death/${encodeURIComponent(replayId)}`,
      { headers: { 'x-session-id': sessionId } },
      token
    ),

  sendAntiCheatHeartbeat: (
    payload: {
      sessionId: string;
      seq: number;
      clientTs: number;
      perfNow: number;
      tabHidden: boolean;
      challenge: string;
      clientFlags: string[];
      digest: string;
      stats: {
        hp: number;
        maxHp: number;
        armorHp: number;
        maxArmorHp: number;
        ammo: number;
        magSize: number;
        speedKmh: number;
        kills: number;
        inVehicle: boolean;
        matchStage: string;
        x: number;
        z: number;
      };
    },
    token?: string | null
  ) =>
    apiFetch<{
      ok: boolean;
      sessionId: string;
      seq: number;
      status: 'VERIFIED' | 'WARNING' | 'FLAGGED';
      challenge: string;
      serverTs: number;
      flags: string[];
    }>(
      '/api/anticheat/heartbeat',
      {
        method: 'POST',
        headers: { 'x-session-id': payload.sessionId },
        body: JSON.stringify(payload),
      },
      token
    ),
};
