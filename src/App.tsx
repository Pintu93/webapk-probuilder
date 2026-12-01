import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Crosshair,
  Film,
  Gamepad2,
  Home,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Trophy,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LobbyOverlay } from './components/LobbyOverlay.tsx';
import { GameHud } from './components/GameHud.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { DevMetricsOverlay } from './components/DevMetricsOverlay.tsx';
import { LandscapeGuard } from './components/LandscapeGuard.tsx';
import { MissionsModal } from './components/MissionsModal.tsx';
import { LoginScreen } from './components/LoginScreen.tsx';
import { PlayerProfileModal } from './components/PlayerProfileModal.tsx';
import { MatchReplayModal } from './components/MatchReplayModal.tsx';
import { AdminPanelModal } from './components/AdminPanelModal.tsx';
import { StatsOverviewModal } from './components/StatsOverviewModal.tsx';
import { TacticalMapModal } from './components/TacticalMapModal.tsx';
import {
  ThreeEngine,
  type BackpackConsumable,
  type DamagePopupEvent,
  type GameMode,
  type GamePhase,
  type HudSnapshot,
  type KillFeedEvent,
  type KillcamPlaybackProgress,
  type KillstreakEvent,
  type LobbyCameraMode,
  type MatchResult,
  type WorldGenConfig,
} from './game/ThreeEngine.ts';
import { AntiCheatMonitor } from './lib/antiCheat.ts';
import { audioFX } from './game/audio.ts';
import { getHeroConfig, getVehicleConfig, getXpForNextLevel } from './game/config.ts';
import {
  getWeaponById,
  loadPlayerWardrobe,
  savePlayerWardrobe,
  type PlayerWardrobe,
} from './game/catalog.ts';
import {
  claimDailyMission,
  loadDailyMissions,
  recordMissionMetric,
  type DailyMissionState,
  type MissionMetric,
} from './game/missions.ts';
import { GAME_MAPS, getMapDef, type GameMapId } from './game/maps.ts';
import {
  loadGameSettings,
  saveGameSettings,
  type EngineTelemetry,
  type GameSettings,
} from './game/settings.ts';
import {
  getDefaultSlotLayout,
  loadHudLayoutState,
  saveHudLayoutState,
  type HudLayoutState,
  type HudSlotId,
} from './game/hudLayout.ts';
import {
  acceptFriendRequest,
  addFirestoreChronicle,
  addFirestoreMatchRecord,
  cancelFriendRequest,
  declineFriendRequest,
  ensureFirestoreProfile,
  getOrCreatePermanentPlayerId,
  removeFriend,
  sanitizeClan,
  searchDirectoryPlayers,
  sendFriendRequestByPlayerId,
  subscribeFriendRequests,
  subscribeFriendsWithPresence,
  subscribeMatchHistory,
  syncDirectoryPresence,
  syncFirestoreProfile,
  type BiomeId,
  type FriendRequestDoc,
  type FriendWithPresence,
  type HeroId,
  type MatchRecordDoc,
  type SkinId,
  type VehicleId,
} from './lib/firestoreStore.ts';
import { apiClient, type FastNarrativeDispatch } from './lib/apiClient.ts';

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  ep: 40,
  maxEp: 100,
  armorHp: 75,
  maxArmorHp: 75,
  helmetLevel: 2,
  bagLevel: 2,
  bagUsed: 42,
  bagMax: 200,
  kills: 0,
  alive: 100,
  mode: 'BR',
  matchStage: 'combat',
  stageCountdown: 0,
  flybyProgress: 1,
  heroName: 'CYBER FROST',
  heroTag: 'MYTHIC',
  heroPerk: '+10% Sprint Velocity',
  mapName: 'CLOCK TOWER',
  mapSubtitle: 'Central Landmark & High-Tier Loot',
  dropAltitudeM: 0,
  parachuteOpen: false,
  liftCooldown: 0,
  liftMaxCooldown: 3.5,
  nearLiftPad: false,
  sector: 'CLOCK TOWER',
  headingDeg: 0,
  weaponIdx: 0,
  weaponNames: ['AK-47 BASTAR', 'AWM RAIPUR', 'DARANTI (SICKLE)'],
  weaponSlots: [
    {
      idx: 0,
      id: 'ak47',
      name: 'AK-47 BASTAR',
      category: 'AR',
      rarity: 'EPIC',
      damage: 36,
      magSize: 30,
      ammo: 30,
      reserve: 210,
      melee: false,
    },
    {
      idx: 1,
      id: 'awm',
      name: 'AWM RAIPUR',
      category: 'SNIPER',
      rarity: 'MYTHIC',
      damage: 98,
      magSize: 5,
      ammo: 5,
      reserve: 35,
      melee: false,
    },
    {
      idx: 2,
      id: 'daranti',
      name: 'DARANTI (SICKLE)',
      category: 'FARMING',
      rarity: 'RARE',
      damage: 45,
      magSize: 1,
      ammo: 1,
      reserve: 999,
      melee: true,
    },
  ],
  activeWeaponName: 'AK-47 BASTAR',
  activeWeaponCategory: 'AR',
  isMeleeWeapon: false,
  ammo: 30,
  reserve: 210,
  reloading: false,
  ads: false,
  sniperScope: false,
  scopeZoom: 1,
  stance: 'STAND',
  medkits: 3,
  bandages: 4,
  energyDrinks: 2,
  armorKits: 2,
  glooWalls: 4,
  inVehicle: false,
  vehicleName: 'HARVESTER KING',
  vehicleSpecial: 'SPINNING CUTTER REEL',
  vehicleCamMode: 'chase',
  vehicleSeatIndex: 0,
  vehicleSeats: [],
  vehicleOnRail: false,
  isFlyingVehicle: false,
  isWaterVehicle: false,
  altitudeM: 0,
  speedKmh: 0,
  interactPrompt: '',
  nearbyLootPrompt: '',
  nearbyLoot: [],
  terrainSurface: 'grass',
  zoneRadius: 600,
  zoneTimer: 320,
  outsideZone: false,
  hitmarkerKind: 'none',
  damageFlash: 0,
  weatherMode: 'biome',
  weatherCycle: 'clear',
  activeEmote: null,
  pointerLocked: false,
  fpsTarget: 60,
  liveFps: 60,
  waypointActive: false,
  waypointDistM: 0,
  waypointBearingDeg: 0,
  autoSprintLocked: false,
  supplyDropCooldown: 0,
  supplyDropMaxCooldown: 45,
};

function GameShell() {
  const { user, signingIn, authError, signInWithGoogle, logout, getIdToken } = useAuth();

  // Login screen gate & Player profile state (Permanent Player ID + separately toggleable Lobby Profile)
  const [enteredApp, setEnteredApp] = useState(false);
  const [playerId, setPlayerId] = useState<string>(() => getOrCreatePermanentPlayerId());
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'friends'>('profile');
  const [replayModalOpen, setReplayModalOpen] = useState(false);
  const [profileVisible, setProfileVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('cg_fire_profile_visible_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [callsign, setCallsign] = useState(() => {
    try {
      return localStorage.getItem('cg_fire_callsign_v1') || 'CG_COMMANDER';
    } catch {
      return 'CG_COMMANDER';
    }
  });
  const [clan, setClan] = useState(() => {
    try {
      return sanitizeClan(localStorage.getItem('cg_fire_clan_v1') || '');
    } catch {
      return '';
    }
  });
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(20);
  const [gold, setGold] = useState(500);
  const [diamonds, setDiamonds] = useState(120);
  const [selectedHero, setSelectedHero] = useState<HeroId>('cyber_frost');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleId>('harvester');
  const [selectedSkin, setSelectedSkin] = useState<SkinId>('dragon_gold');
  const [activeWeaponIdx, setActiveWeaponIdx] = useState(0);
  const [gameMode, setGameMode] = useState<GameMode>('BR');
  const [worldConfig, setWorldConfig] = useState<WorldGenConfig>({
    mapId: 'clock_tower',
    seed: 'CLOCK-74',
    biome: 'canyon_gold',
    roughness: 1.0,
    structureDensity: 1.0,
  });

  // Wardrobe (104+ guns, clothes, helmets, armor, bags, gloo walls, emotes) & 12-Hour Auto-Rotating Missions
  const [wardrobe, setWardrobe] = useState<PlayerWardrobe>(() => loadPlayerWardrobe());
  const [dailyMissions, setDailyMissions] = useState<DailyMissionState[]>(() => loadDailyMissions());
  const [missionsOpen, setMissionsOpen] = useState(false);

  // Game Settings, Custom HUD Layout, Admin Panel & Hidden Developer Metrics
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [statsOverviewOpen, setStatsOverviewOpen] = useState(false);
  const [globalAnnouncement, setGlobalAnnouncement] = useState('');
  const [hudLayoutState, setHudLayoutState] = useState<HudLayoutState>(() => loadHudLayoutState());
  const [hudEditorOpen, setHudEditorOpen] = useState(false);
  const [tacticalMapOpen, setTacticalMapOpen] = useState(false);
  const [devMetricsVisible, setDevMetricsVisible] = useState(false);

  // Game & Mobile App UI state
  const [phase, setPhase] = useState<GamePhase>('lobby');
  const [deathReplayId, setDeathReplayId] = useState<string | null>(null);
  const [killcamLoading, setKillcamLoading] = useState(false);
  const [killcamState, setKillcamState] = useState<KillcamPlaybackProgress | null>(null);
  const antiCheatMonitorRef = useRef<AntiCheatMonitor | null>(null);
  const sessionKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 24)
      : `sess_${Date.now().toString(36)}`
  );
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [damagePopups, setDamagePopups] = useState<DamagePopupEvent[]>([]);
  const [killFeed, setKillFeed] = useState<KillFeedEvent[]>([]);
  const [activeKillstreak, setActiveKillstreak] = useState<KillstreakEvent | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [matchHistory, setMatchHistory] = useState<MatchRecordDoc[]>(() => {
    try {
      const raw = localStorage.getItem('cg_fire_local_match_history_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as MatchRecordDoc[]).slice(0, 60) : [];
    } catch {
      return [];
    }
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [friends, setFriends] = useState<FriendWithPresence[]>([]);
  const [incomingFriendReqs, setIncomingFriendReqs] = useState<FriendRequestDoc[]>([]);
  const [outgoingFriendReqs, setOutgoingFriendReqs] = useState<FriendRequestDoc[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);

  // Dynamic field event toast state
  const [latestDispatch, setLatestDispatch] = useState<FastNarrativeDispatch | null>(null);
  const [hudDispatchVisible, setHudDispatchVisible] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ThreeEngine | null>(null);
  const toastTimerRef = useRef<number>(0);
  const killstreakTimerRef = useRef<number>(0);
  const lastAutoDispatchRef = useRef<number>(0);
  const profileSyncTimerRef = useRef<number>(0);
  const hudSnapshotBeforeEditRef = useRef<HudLayoutState | null>(null);

  const stateRef = useRef({
    user,
    callsign,
    clan,
    level,
    xp,
    gold,
    diamonds,
    selectedHero,
    selectedVehicle,
    selectedSkin,
    worldConfig,
    hud,
    phase,
    settings,
  });
  stateRef.current = {
    user,
    callsign,
    clan,
    level,
    xp,
    gold,
    diamonds,
    selectedHero,
    selectedVehicle,
    selectedSkin,
    worldConfig,
    hud,
    phase,
    settings,
  };

  const tryLockLandscape = useCallback(() => {
    try {
      const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // Orientation lock is only allowed in fullscreen on supported mobile browsers
    }
  }, []);

  // Track Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) tryLockLandscape();
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [tryLockLandscape]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen?.()
        .then(() => tryLockLandscape())
        .catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [tryLockLandscape]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    const prevPreset = stateRef.current.settings.controlPreset;
    setSettings(next);
    saveGameSettings(next);
    audioFX.setVolume(next.masterVolume);
    engineRef.current?.applySettings(next);
    if (next.controlPreset !== prevPreset) {
      const mappedSlot: HudSlotId =
        next.controlPreset === 'claw4'
          ? 'hud3'
          : next.controlPreset === 'claw3'
            ? 'hud2'
            : 'hud1';
      setHudLayoutState((curr) => {
        const updated: HudLayoutState = { ...curr, activeSlot: mappedSlot };
        saveHudLayoutState(updated);
        return updated;
      });
    }
  }, []);

  const handleOpenHudEditor = useCallback(() => {
    audioFX.click();
    setSettingsOpen(false);
    hudSnapshotBeforeEditRef.current = JSON.parse(JSON.stringify(hudLayoutState)) as HudLayoutState;
    if (stateRef.current.phase === 'playing') {
      engineRef.current?.setPaused(true);
    }
    setHudEditorOpen(true);
  }, [hudLayoutState]);

  const handleChangeHudLayout = useCallback((next: HudLayoutState) => {
    setHudLayoutState(next);
  }, []);

  const handleResetHudSlot = useCallback(
    (slotId: HudSlotId) => {
      audioFX.click();
      setHudLayoutState((curr) => ({
        ...curr,
        slots: {
          ...curr.slots,
          [slotId]: getDefaultSlotLayout(slotId),
        },
      }));
      showToast(`${slotId.toUpperCase()} RESET TO DEFAULT`);
    },
    [showToast]
  );

  const handleSaveHudEditor = useCallback(() => {
    audioFX.click();
    saveHudLayoutState(hudLayoutState);
    hudSnapshotBeforeEditRef.current = null;
    setHudEditorOpen(false);
    if (stateRef.current.phase === 'playing') {
      engineRef.current?.setPaused(false);
    }
    showToast('CUSTOM HUD LAYOUT SAVED!');
  }, [hudLayoutState, showToast]);

  const handleExitHudEditor = useCallback(() => {
    audioFX.click();
    if (hudSnapshotBeforeEditRef.current) {
      setHudLayoutState(hudSnapshotBeforeEditRef.current);
      hudSnapshotBeforeEditRef.current = null;
    }
    setHudEditorOpen(false);
    if (stateRef.current.phase === 'playing') {
      engineRef.current?.setPaused(false);
    }
  }, []);

  const handleToggleProfileVisible = useCallback(() => {
    audioFX.click();
    setProfileVisible((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('cg_fire_profile_visible_v1', String(next));
      } catch {
        // Ignore storage error
      }
      showToast(next ? 'LOBBY PROFILE DISPLAY ON' : 'LOBBY PROFILE TURNED OFF');
      return next;
    });
  }, [showToast]);

  const handleRefreshMissionCycle = useCallback(() => {
    setDailyMissions(loadDailyMissions());
    showToast('NEW 12-HOUR MISSIONS ROTATED!');
  }, [showToast]);

  // Auto-rotate missions live every 12 hours while the app stays open
  useEffect(() => {
    const id = window.setInterval(() => {
      const latest = loadDailyMissions();
      setDailyMissions((prev) => {
        if (prev.length !== latest.length || prev[0]?.id !== latest[0]?.id) {
          return latest;
        }
        return prev;
      });
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const handleToggleDevMetrics = useCallback(() => {
    audioFX.dispatchPing();
    setDevMetricsVisible((prev) => {
      const next = !prev;
      showToast(next ? 'DEVELOPER METRICS ENABLED' : 'DEVELOPER METRICS HIDDEN');
      return next;
    });
  }, [showToast]);

  // Hydrate live admin announcement banner on startup
  useEffect(() => {
    let active = true;
    fetch('/api/announcement')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { message?: string } | null) => {
        if (active && typeof data?.message === 'string') {
          setGlobalAnnouncement(data.message);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const getTelemetrySnapshot = useCallback((): EngineTelemetry => {
    return (
      engineRef.current?.getTelemetry() ?? {
        fps: 60,
        frameTimeMs: 16.7,
        drawCalls: 0,
        triangles: 0,
      }
    );
  }, []);

  const persistProfileSoon = useCallback(
    (overrides?: Partial<{
      callsign: string;
      clan: string;
      level: number;
      xp: number;
      gold: number;
      diamonds: number;
      selectedHero: HeroId;
      selectedVehicle: VehicleId;
      selectedSkin: SkinId;
      worldSeed: string;
      biome: BiomeId;
    }>) => {
      const u = stateRef.current.user;
      if (!u) return;
      clearTimeout(profileSyncTimerRef.current);
      profileSyncTimerRef.current = window.setTimeout(async () => {
        const s = stateRef.current;
        const payload = {
          callsign: overrides?.callsign ?? s.callsign,
          clan: overrides?.clan ?? s.clan,
          level: overrides?.level ?? s.level,
          xp: overrides?.xp ?? s.xp,
          gold: overrides?.gold ?? s.gold,
          diamonds: overrides?.diamonds ?? s.diamonds,
          selectedHero: overrides?.selectedHero ?? s.selectedHero,
          selectedVehicle: overrides?.selectedVehicle ?? s.selectedVehicle,
          selectedSkin: overrides?.selectedSkin ?? s.selectedSkin,
          worldSeed: overrides?.worldSeed ?? s.worldConfig.seed,
          biome: overrides?.biome ?? s.worldConfig.biome,
        };
        try {
          await syncFirestoreProfile(u.uid, payload);
        } catch {
          // Offline or unverified skip
        }
        try {
          const token = await getIdToken();
          if (token) {
            await apiClient.updateSqlProfile(token, {
              callsign: payload.callsign,
              level: payload.level,
              xp: payload.xp,
              gold: payload.gold,
              diamonds: payload.diamonds,
              selectedHero: payload.selectedHero,
              selectedVehicle: payload.selectedVehicle,
              selectedSkin: payload.selectedSkin,
            });
          }
        } catch {
          // Offline skip
        }
      }, 650);
    },
    [getIdToken]
  );

  // Automatic dynamic tactical events during gameplay (works cleanly online, silently skips offline)
  const triggerFieldEvent = useCallback(
    async (eventType: string, sectorOverride?: string) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const s = stateRef.current;
      try {
        const token = await getIdToken();
        const sector = sectorOverride || engineRef.current?.getCurrentSector() || s.hud.sector;
        const res = await apiClient.requestFastDispatch(
          {
            worldSeed: s.worldConfig.seed,
            biome: s.worldConfig.biome,
            sector,
            heroName: getHeroConfig(s.selectedHero).name,
            vehicleName: getVehicleConfig(s.selectedVehicle).name,
            eventType,
            kills: s.hud.kills,
            hp: s.hud.hp,
            aliveCount: s.hud.alive,
          },
          token
        );
        setLatestDispatch(res.dispatch);
        if (s.phase === 'playing') {
          setHudDispatchVisible(true);
          audioFX.dispatchPing();
        }
      } catch {
        // Non-blocking in mobile gameplay
      }
    },
    [getIdToken]
  );

  // Hydrate Firestore + Cloud SQL + Friends + Friend Requests when Google user signs in
  useEffect(() => {
    if (!user) {
      try {
        const raw = localStorage.getItem('cg_fire_local_match_history_v1');
        const parsed = raw ? JSON.parse(raw) : [];
        setMatchHistory(Array.isArray(parsed) ? (parsed as MatchRecordDoc[]).slice(0, 60) : []);
      } catch {
        setMatchHistory([]);
      }
      setStatsLoading(false);
      setFriends([]);
      setIncomingFriendReqs([]);
      setOutgoingFriendReqs([]);
      setFriendsLoading(false);
      return;
    }
    setEnteredApp(true);
    let cancelled = false;
    setStatsLoading(true);
    setFriendsLoading(true);
    let unsubMatches: (() => void) | null = null;
    let unsubFriends: (() => void) | null = null;
    let unsubFriendReqs: (() => void) | null = null;

    (async () => {
      const fallbackName =
        (user.displayName || user.email?.split('@')[0] || 'CG_COMMANDER')
          .toUpperCase()
          .replace(/[^A-Z0-9_ ]/g, '')
          .slice(0, 20) || 'CG_COMMANDER';

      let resolvedPlayerId = getOrCreatePermanentPlayerId(user.uid);
      let resolvedCallsign = fallbackName;
      let resolvedClan = stateRef.current.clan;
      let resolvedLevel = stateRef.current.level;
      let resolvedHero = stateRef.current.selectedHero;

      try {
        if (!cancelled) setPlayerId(resolvedPlayerId);
        const fsProfile = await ensureFirestoreProfile(user.uid, {
          playerId: resolvedPlayerId,
          callsign: fallbackName,
          clan: stateRef.current.clan,
          level: stateRef.current.level,
          xp: stateRef.current.xp,
          gold: stateRef.current.gold,
          diamonds: stateRef.current.diamonds,
          selectedHero: stateRef.current.selectedHero,
          selectedVehicle: stateRef.current.selectedVehicle,
          selectedSkin: stateRef.current.selectedSkin,
          worldSeed: stateRef.current.worldConfig.seed,
          biome: stateRef.current.worldConfig.biome,
        });
        if (fsProfile && !cancelled) {
          if (fsProfile.playerId) {
            resolvedPlayerId = fsProfile.playerId;
            setPlayerId(fsProfile.playerId);
          }
          resolvedCallsign = fsProfile.callsign;
          resolvedClan = sanitizeClan(fsProfile.clan ?? '');
          resolvedLevel = fsProfile.level;
          resolvedHero = fsProfile.selectedHero;
          setCallsign(fsProfile.callsign);
          setClan(resolvedClan);
          try {
            localStorage.setItem('cg_fire_clan_v1', resolvedClan);
          } catch {
            // Ignore storage quota errors
          }
          setLevel(fsProfile.level);
          setXp(fsProfile.xp);
          setGold(fsProfile.gold);
          setDiamonds(fsProfile.diamonds);
          setSelectedHero(fsProfile.selectedHero);
          setSelectedVehicle(fsProfile.selectedVehicle);
          setSelectedSkin(fsProfile.selectedSkin);
          setWorldConfig((prev) => ({
            ...prev,
            seed: fsProfile.worldSeed || prev.seed,
            biome: fsProfile.biome || prev.biome,
          }));
          engineRef.current?.updateLoadout({
            hero: fsProfile.selectedHero,
            vehicle: fsProfile.selectedVehicle,
            skin: fsProfile.selectedSkin,
          });
        }
      } catch {
        // Ignore offline warning
      }

      if (!cancelled) {
        try {
          await syncDirectoryPresence(user.uid, {
            playerId: resolvedPlayerId,
            callsign: resolvedCallsign,
            clan: resolvedClan,
            level: resolvedLevel,
            selectedHero: resolvedHero,
            online: true,
            statusText: stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused' ? 'IN MATCH' : 'IN LOBBY',
          });
        } catch {
          // Offline or unverified skip
        }

        try {
          unsubMatches = subscribeMatchHistory(
            user.uid,
            (records) => {
              if (!cancelled) {
                setMatchHistory(records);
                setStatsLoading(false);
              }
            },
            () => {
              if (!cancelled) setStatsLoading(false);
            }
          );
        } catch {
          setStatsLoading(false);
        }

        try {
          unsubFriends = subscribeFriendsWithPresence(
            user.uid,
            (list) => {
              if (!cancelled) {
                setFriends(list);
                setFriendsLoading(false);
              }
            },
            () => {
              if (!cancelled) setFriendsLoading(false);
            }
          );
        } catch {
          setFriendsLoading(false);
        }

        try {
          unsubFriendReqs = subscribeFriendRequests(
            user.uid,
            ({ incoming, outgoing }) => {
              if (!cancelled) {
                setIncomingFriendReqs(incoming);
                setOutgoingFriendReqs(outgoing);
              }
            },
            () => {}
          );
        } catch {
          // Non-fatal
        }
      }

      try {
        const token = await getIdToken();
        if (token && !cancelled) {
          await apiClient.syncSqlProfile(token, fallbackName);
        }
      } catch {
        // Ignore offline warning
      }
    })();

    return () => {
      cancelled = true;
      unsubMatches?.();
      unsubFriends?.();
      unsubFriendReqs?.();
    };
  }, [user, getIdToken]);

  // Keep user's public directory online presence & match status fresh
  useEffect(() => {
    if (!user) return;
    const publishOnline = (online: boolean) => {
      const s = stateRef.current;
      void syncDirectoryPresence(user.uid, {
        playerId,
        callsign: s.callsign,
        clan: s.clan,
        level: s.level,
        selectedHero: s.selectedHero,
        online,
        statusText: !online ? 'OFFLINE' : s.phase === 'playing' || s.phase === 'paused' ? 'IN MATCH' : 'IN LOBBY',
      }).catch(() => {});
    };

    publishOnline(true);
    const heartbeat = window.setInterval(() => publishOnline(true), 45_000);
    const handleUnload = () => publishOnline(false);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.clearInterval(heartbeat);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [user, playerId, phase, callsign, clan, level, selectedHero]);

  // Client-side Anti-Cheat memory/timer scanner & server challenge-response heartbeat during live gameplay
  useEffect(() => {
    if (phase !== 'playing') {
      antiCheatMonitorRef.current?.stop();
      return;
    }

    const monitor = new AntiCheatMonitor({
      sessionId: sessionKeyRef.current,
      getSample: () => engineRef.current?.getAntiCheatSample() ?? null,
      getToken: () => getIdToken(),
      onUpdate: (update) => {
        if (update.status === 'FLAGGED') {
          showToast('SECURITY NOTICE: UNUSUAL CLIENT TIMING/STATE DETECTED');
        }
      },
    });
    antiCheatMonitorRef.current = monitor;
    monitor.start(8000);

    return () => {
      monitor.dispose();
      if (antiCheatMonitorRef.current === monitor) {
        antiCheatMonitorRef.current = null;
      }
    };
  }, [phase, getIdToken, showToast]);

  // Mount Three.js Engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new ThreeEngine(
      mount,
      stateRef.current.worldConfig,
      {
        hero: stateRef.current.selectedHero,
        vehicle: stateRef.current.selectedVehicle,
        skin: stateRef.current.selectedSkin,
        mode: gameMode,
        wardrobe,
      },
      {
        onHudSnapshot: (snapshot) => setHud(snapshot),
        onSectorEnter: (sector) => {
          showToast(`SECTOR: ${sector}`);
          const now = Date.now();
          if (now - lastAutoDispatchRef.current > 24000) {
            lastAutoDispatchRef.current = now;
            void triggerFieldEvent('sector_arrival', sector);
          }
        },
        onCombatEvent: (eventType, sector) => {
          const now = Date.now();
          if (eventType === 'match_start' || now - lastAutoDispatchRef.current > 22000) {
            lastAutoDispatchRef.current = now;
            void triggerFieldEvent(eventType, sector);
          }
        },
        onMatchEnd: (result) => {
          setPhase('ended');
          setMatchResult(result);
          setDeathReplayId(null);
          setKillcamState(null);
          setHudDispatchVisible(false);
          setActiveKillstreak(null);
          clearTimeout(killstreakTimerRef.current);

          const s = stateRef.current;
          if (!result.victory && result.deathReplay) {
            const payload = {
              ...result.deathReplay,
              playerCallsign: s.callsign,
            };
            void getIdToken()
              .catch(() => null)
              .then((token) => apiClient.uploadDeathReplay(payload, sessionKeyRef.current, token))
              .then((uploaded) => {
                setDeathReplayId(uploaded.replayId);
              })
              .catch(() => {
                // Non-fatal offline skip
              });
          }

          let nextLevel = s.level;
          let nextXp = s.xp + result.xpEarned;
          while (nextXp >= getXpForNextLevel(nextLevel)) {
            nextXp -= getXpForNextLevel(nextLevel);
            nextLevel++;
          }
          const nextGold = s.gold + result.goldEarned;
          setLevel(nextLevel);
          setXp(nextXp);
          setGold(nextGold);
          persistProfileSoon({ level: nextLevel, xp: nextXp, gold: nextGold });

          if (s.user) {
            const summary = `${result.victory ? 'BOOYAH Victory' : 'Eliminated'} in ${result.sector} (${result.kills} kills, ${result.damageDealt} dmg, ${result.durationSec}s)`;
            void addFirestoreChronicle(s.user.uid, {
              worldSeed: result.worldSeed,
              sector: result.sector,
              category: 'match',
              headline: result.victory ? 'BOOYAH VICTORY' : 'OPERATION CONCLUDED',
              body: summary,
            }).catch(() => {});

            void addFirestoreMatchRecord(s.user.uid, {
              mapId: result.mapId,
              mapName: getMapDef(result.mapId).name,
              mode: result.mode,
              kills: result.kills,
              deaths: result.victory ? 0 : 1,
              victory: result.victory,
              damageDealt: result.damageDealt,
              durationSec: result.durationSec,
              xpEarned: result.xpEarned,
            }).catch(() => {});

            void getIdToken().then(async (token) => {
              if (!token) return;
              try {
                await apiClient.recordSqlMatch(token, {
                  worldSeed: result.worldSeed,
                  mode: result.mode,
                  heroId: s.selectedHero,
                  vehicleId: s.selectedVehicle,
                  kills: result.kills,
                  victory: result.victory,
                  xpEarned: result.xpEarned,
                  durationSec: result.durationSec,
                  narrativeSummary: summary,
                });
              } catch {
                // Offline skip
              }
            });
          } else {
            const localRec: MatchRecordDoc = {
              id: `local_${Date.now().toString(36)}`,
              uid: 'guest',
              mapId: result.mapId,
              mapName: getMapDef(result.mapId).name,
              mode: result.mode,
              kills: result.kills,
              deaths: result.victory ? 0 : 1,
              victory: result.victory,
              damageDealt: result.damageDealt,
              durationSec: result.durationSec,
              xpEarned: result.xpEarned,
              createdAt: Date.now(),
            };
            setMatchHistory((prev) => {
              const next = [localRec, ...prev].slice(0, 60);
              try {
                localStorage.setItem('cg_fire_local_match_history_v1', JSON.stringify(next));
              } catch {
                // Ignore storage quota errors
              }
              return next;
            });
          }
        },
        onToast: (msg) => showToast(msg),
        onDamagePopup: (popup) => {
          setDamagePopups((prev) => [...prev.slice(-6), popup]);
          window.setTimeout(() => {
            setDamagePopups((prev) => prev.filter((p) => p.id !== popup.id));
          }, 700);
        },
        onKillFeed: (entry) => {
          setKillFeed((prev) => [...prev.slice(-4), entry]);
        },
        onKillstreak: (event) => {
          setActiveKillstreak(event);
          clearTimeout(killstreakTimerRef.current);
          killstreakTimerRef.current = window.setTimeout(() => {
            setActiveKillstreak((cur) => (cur?.id === event.id ? null : cur));
          }, 2400);
        },
        onPauseToggle: () => {
          setPhase((prev) => {
            if (prev === 'playing') {
              engine.setPaused(true);
              return 'paused';
            }
            if (prev === 'paused') {
              engine.setPaused(false);
              return 'playing';
            }
            return prev;
          });
        },
        onMissionProgress: (metric: MissionMetric, delta: number) => {
          const { missions, newlyCompleted } = recordMissionMetric(metric, delta);
          setDailyMissions(missions);
          if (newlyCompleted.length > 0) {
            audioFX.booyah();
            showToast(`MISSION COMPLETE: ${newlyCompleted[0].title}!`);
          }
        },
        onKillcamProgress: (state) => {
          setKillcamState(state);
        },
      }
    );

    engineRef.current = engine;
    audioFX.setVolume(settings.masterVolume);
    engine.applySettings(settings);
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts: M toggles Tactical Map in-game (or Mute in lobby); U toggles Mute anytime
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'KeyM') {
        if (stateRef.current.phase === 'playing') {
          e.preventDefault();
          setTacticalMapOpen((open) => {
            const next = !open;
            if (next) engineRef.current?.exitPointerLock();
            return next;
          });
          return;
        }
        setMuted((m) => {
          audioFX.setMuted(!m);
          return !m;
        });
      } else if (e.code === 'KeyU') {
        setMuted((m) => {
          audioFX.setMuted(!m);
          return !m;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((m) => {
      audioFX.setMuted(!m);
      return !m;
    });
  }, []);

  const handleSelectHero = useCallback(
    (id: HeroId) => {
      audioFX.click();
      setSelectedHero(id);
      engineRef.current?.updateLoadout({ hero: id });
      persistProfileSoon({ selectedHero: id });
    },
    [persistProfileSoon]
  );

  const handleSelectVehicle = useCallback(
    (id: VehicleId) => {
      audioFX.click();
      setSelectedVehicle(id);
      engineRef.current?.updateLoadout({ vehicle: id });
      persistProfileSoon({ selectedVehicle: id });
    },
    [persistProfileSoon]
  );

  const handleSelectSkin = useCallback(
    (id: SkinId) => {
      audioFX.click();
      setSelectedSkin(id);
      engineRef.current?.updateLoadout({ skin: id });
      persistProfileSoon({ selectedSkin: id });
    },
    [persistProfileSoon]
  );

  const handleSelectWeapon = useCallback((idx: number) => {
    setActiveWeaponIdx(idx);
    engineRef.current?.switchWeapon(idx);
  }, []);

  const handleUpdateWardrobe = useCallback(
    (next: PlayerWardrobe) => {
      audioFX.click();
      setWardrobe(next);
      savePlayerWardrobe(next);
      engineRef.current?.updateWardrobe(next);
      const w0 = getWeaponById(next.weaponSlots[0]).name;
      showToast(`LOADOUT UPDATED • ${w0}`);
    },
    [showToast]
  );

  const handlePreviewEmote = useCallback((emoteId: string) => {
    engineRef.current?.triggerEmote(emoteId);
  }, []);

  const handleClaimMission = useCallback(
    (missionId: string) => {
      const { missions, goldEarned, xpEarned } = claimDailyMission(missionId);
      setDailyMissions(missions);
      if (goldEarned > 0 || xpEarned > 0) {
        audioFX.booyah();
        const s = stateRef.current;
        let nextLevel = s.level;
        let nextXp = s.xp + xpEarned;
        while (nextXp >= getXpForNextLevel(nextLevel)) {
          nextXp -= getXpForNextLevel(nextLevel);
          nextLevel++;
        }
        const nextGold = s.gold + goldEarned;
        setLevel(nextLevel);
        setXp(nextXp);
        setGold(nextGold);
        persistProfileSoon({ level: nextLevel, xp: nextXp, gold: nextGold });
        showToast(`MISSION CLAIMED: +${goldEarned} GOLD & +${xpEarned} XP`);
      }
    },
    [persistProfileSoon, showToast]
  );

  const handleSelectMode = useCallback((mode: GameMode) => {
    audioFX.click();
    setGameMode(mode);
    engineRef.current?.updateLoadout({ mode });
  }, []);

  const handleUpdateWorldConfig = useCallback(
    (cfg: WorldGenConfig) => {
      setWorldConfig(cfg);
      engineRef.current?.regenerateWorld(cfg);
      persistProfileSoon({ worldSeed: cfg.seed, biome: cfg.biome });
    },
    [persistProfileSoon]
  );

  const handleSelectMap = useCallback(
    (mapId: GameMapId) => {
      audioFX.click();
      const mapDef = getMapDef(mapId);
      if (stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused') {
        // Fast-travel smoothly inside the unified mega-island without triggering a heavy world rebuild
        setWorldConfig((prev) => ({ ...prev, mapId }));
        engineRef.current?.fastTravelToDistrict(mapId);
        return;
      }
      const nextCfg: WorldGenConfig = {
        ...stateRef.current.worldConfig,
        mapId,
        seed: mapDef.defaultSeed,
        biome: mapDef.defaultBiome,
      };
      setWorldConfig(nextCfg);
      engineRef.current?.regenerateWorld(nextCfg);
      persistProfileSoon({ worldSeed: nextCfg.seed, biome: nextCfg.biome });
      showToast(`MAP: ${mapDef.name}`);
    },
    [persistProfileSoon, showToast]
  );

  const handleSaveWorldToSql = useCallback(
    async (cfg: WorldGenConfig, title: string, loreSummary: string) => {
      const token = await getIdToken();
      if (!token) {
        showToast('Login with Google to save custom seeds');
        return;
      }
      await apiClient.saveSqlWorld(token, {
        seed: cfg.seed,
        title,
        biome: cfg.biome,
        roughness: cfg.roughness,
        structureDensity: cfg.structureDensity,
        loreSummary,
      });
      showToast(`SEED SAVED: ${title}`);
    },
    [getIdToken, showToast]
  );

  const handleApplyNarrativeChoice = useCallback(
    (choice: FastNarrativeDispatch['choices'][number]) => {
      engineRef.current?.applyNarrativeMutation(choice.effectType);
      setHudDispatchVisible(false);
    },
    []
  );

  const handleUpdateClan = useCallback(
    (nextClan: string) => {
      const cleaned = sanitizeClan(nextClan);
      audioFX.click();
      setClan(cleaned);
      try {
        localStorage.setItem('cg_fire_clan_v1', cleaned);
      } catch {
        // Ignore storage quota errors
      }
      persistProfileSoon({ clan: cleaned });
      const u = stateRef.current.user;
      if (u) {
        void syncDirectoryPresence(u.uid, {
          playerId,
          callsign: stateRef.current.callsign,
          clan: cleaned,
          level: stateRef.current.level,
          selectedHero: stateRef.current.selectedHero,
          online: true,
          statusText: stateRef.current.phase === 'playing' || stateRef.current.phase === 'paused' ? 'IN MATCH' : 'IN LOBBY',
        }).catch(() => {});
      }
      showToast(cleaned ? `CLAN AFFILIATION UPDATED: ${cleaned}` : 'CLAN AFFILIATION CLEARED');
    },
    [persistProfileSoon, playerId, showToast]
  );

  const handleGrantAdminResources = useCallback(
    (grant: { gold?: number; diamonds?: number; xp?: number }) => {
      audioFX.booyah();
      const s = stateRef.current;
      let nextLevel = s.level;
      let nextXp = s.xp + (grant.xp || 0);
      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel++;
      }
      const nextGold = s.gold + (grant.gold || 0);
      const nextDiamonds = s.diamonds + (grant.diamonds || 0);
      setLevel(nextLevel);
      setXp(nextXp);
      setGold(nextGold);
      setDiamonds(nextDiamonds);
      persistProfileSoon({ level: nextLevel, xp: nextXp, gold: nextGold, diamonds: nextDiamonds });
      const parts: string[] = [];
      if (grant.gold) parts.push(`+${grant.gold} GOLD`);
      if (grant.diamonds) parts.push(`+${grant.diamonds} DIAMONDS`);
      if (grant.xp) parts.push(`+${grant.xp} XP`);
      showToast(`ADMIN GRANT: ${parts.join(' • ')}`);
    },
    [persistProfileSoon, showToast]
  );

  const handleStartMatch = useCallback(() => {
    engineRef.current?.stopKillcamReplay();
    setReplayModalOpen(false);
    setTacticalMapOpen(false);
    setMatchResult(null);
    setDeathReplayId(null);
    setKillcamState(null);
    setKillFeed([]);
    setActiveKillstreak(null);
    clearTimeout(killstreakTimerRef.current);
    setPhase('playing');
    tryLockLandscape();
    engineRef.current?.startMatch(gameMode);
  }, [gameMode, tryLockLandscape]);

  const handleResumeMatch = useCallback(() => {
    setTacticalMapOpen(false);
    setPhase('playing');
    engineRef.current?.setPaused(false);
  }, []);

  const handleReturnLobby = useCallback(() => {
    engineRef.current?.stopKillcamReplay();
    setReplayModalOpen(false);
    setTacticalMapOpen(false);
    setMatchResult(null);
    setDeathReplayId(null);
    setKillcamState(null);
    setHudDispatchVisible(false);
    setActiveKillstreak(null);
    clearTimeout(killstreakTimerRef.current);
    setPhase('lobby');
    engineRef.current?.returnToLobby();
  }, []);

  const handleLaunchKillcam = useCallback(async () => {
    if (!deathReplayId || killcamLoading) return;
    audioFX.click();
    setKillcamLoading(true);
    try {
      const token = await getIdToken().catch(() => null);
      const { clip } = await apiClient.fetchDeathReplay(
        deathReplayId,
        sessionKeyRef.current,
        token
      );
      engineRef.current?.startKillcamReplay(clip as Parameters<ThreeEngine['startKillcamReplay']>[0]);
    } catch {
      showToast('UNABLE TO LOAD SERVER KILLCAM CLIP');
    } finally {
      setKillcamLoading(false);
    }
  }, [deathReplayId, killcamLoading, getIdToken, showToast]);

  const handleBindMinimap = useCallback((canvas: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(canvas);
  }, []);

  const handleLobbyCameraMode = useCallback((mode: LobbyCameraMode) => {
    engineRef.current?.setLobbyCameraMode(mode);
  }, []);

  return (
    <div className="relative h-[100dvh] w-full max-w-full overflow-hidden bg-[#090d16]">
      {/* Isolated WebGL Canvas Mount with touch-action: none */}
      <div ref={canvasMountRef} className="touch-canvas fixed inset-0 z-0 h-full w-full" />

      <OfflineIndicator />

      <LandscapeGuard onRequestLandscapeFullscreen={handleToggleFullscreen} />

      <DevMetricsOverlay
        visible={devMetricsVisible}
        getTelemetry={getTelemetrySnapshot}
        onClose={() => setDevMetricsVisible(false)}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={handleUpdateSettings}
        onOpenHudEditor={handleOpenHudEditor}
        onOpenAdmin={() => {
          audioFX.click();
          setAdminPanelOpen(true);
        }}
        onClose={() => setSettingsOpen(false)}
      />

      <AdminPanelModal
        open={adminPanelOpen}
        callsign={callsign}
        clan={clan}
        playerId={playerId}
        level={level}
        gold={gold}
        diamonds={diamonds}
        friends={friends}
        matchHistory={matchHistory}
        devMetricsVisible={devMetricsVisible}
        globalAnnouncement={globalAnnouncement}
        onAnnouncementChange={setGlobalAnnouncement}
        onGrantResources={handleGrantAdminResources}
        onToggleDevMetrics={handleToggleDevMetrics}
        onOpenHudEditor={handleOpenHudEditor}
        onClose={() => setAdminPanelOpen(false)}
      />

      <MissionsModal
        open={missionsOpen}
        missions={dailyMissions}
        onClaim={handleClaimMission}
        onRefreshCycle={handleRefreshMissionCycle}
        onClose={() => setMissionsOpen(false)}
      />

      <PlayerProfileModal
        open={profileModalOpen}
        initialTab={profileModalTab}
        playerId={playerId}
        callsign={callsign}
        clan={clan}
        level={level}
        xp={xp}
        gold={gold}
        diamonds={diamonds}
        selectedHero={selectedHero}
        selectedVehicle={selectedVehicle}
        isSignedIn={Boolean(user)}
        userEmail={user?.email || null}
        profileVisible={profileVisible}
        matchHistory={matchHistory}
        friends={friends}
        incomingRequests={incomingFriendReqs}
        outgoingRequests={outgoingFriendReqs}
        friendsLoading={friendsLoading}
        onSearchPlayers={async (queryText) => {
          if (!user) throw new Error('Sign in with Google to search for operators.');
          return searchDirectoryPlayers(user.uid, playerId, queryText);
        }}
        onSendFriendRequest={async (targetPlayerId) => {
          if (!user) throw new Error('Sign in with Google to send friend requests.');
          const target = await sendFriendRequestByPlayerId(user.uid, playerId, callsign, targetPlayerId);
          audioFX.click();
          showToast(`REQUEST SENT: ${target.callsign} (PENDING)`);
        }}
        onAcceptFriendRequest={async (req) => {
          if (!user) return;
          await acceptFriendRequest(user.uid, req);
          audioFX.click();
          showToast(`FRIEND ACCEPTED: ${req.senderCallsign}`);
        }}
        onDeclineFriendRequest={async (req) => {
          if (!user) return;
          await declineFriendRequest(user.uid, req);
          audioFX.click();
          showToast(`REQUEST DECLINED: ${req.senderCallsign}`);
        }}
        onCancelFriendRequest={async (req) => {
          await cancelFriendRequest(req.id);
          audioFX.click();
          showToast(`REQUEST CANCELLED: ${req.receiverCallsign}`);
        }}
        onRemoveFriend={async (friend) => {
          if (!user) return;
          await removeFriend(user.uid, playerId, friend);
          audioFX.click();
          showToast(`FRIEND REMOVED: ${friend.liveCallsign}`);
        }}
        onUpdateClan={handleUpdateClan}
        onToggleProfileVisible={handleToggleProfileVisible}
        onSignIn={() => void signInWithGoogle()}
        onLogout={() => {
          if (user) {
            void syncDirectoryPresence(user.uid, {
              playerId,
              callsign,
              clan,
              level,
              selectedHero,
              online: false,
              statusText: 'OFFLINE',
            }).catch(() => {});
          }
          void logout();
          setEnteredApp(false);
        }}
        onClose={() => setProfileModalOpen(false)}
      />

      <MatchReplayModal
        open={replayModalOpen}
        matchResult={matchResult}
        matchHistory={matchHistory}
        callsign={callsign}
        clan={clan}
        deathReplayId={deathReplayId}
        killcamLoading={killcamLoading}
        onLaunchKillcam={() => void handleLaunchKillcam()}
        onClose={() => setReplayModalOpen(false)}
      />

      <StatsOverviewModal
        open={statsOverviewOpen}
        matchHistory={matchHistory}
        callsign={callsign}
        clan={clan}
        level={level}
        isSignedIn={Boolean(user)}
        loading={statsLoading}
        onSignIn={() => void signInWithGoogle()}
        onClose={() => setStatsOverviewOpen(false)}
      />

      {/* Initial Login Screen (Google Sign-In or Guest Callsign) */}
      {!enteredApp && phase === 'lobby' && (
        <LoginScreen
          initialCallsign={callsign}
          playerId={playerId}
          signingIn={signingIn}
          authError={authError}
          muted={muted}
          onSignInWithGoogle={() => {
            audioFX.click();
            void signInWithGoogle();
          }}
          onContinueAsGuest={(guestCallsign) => {
            audioFX.click();
            const permId = getOrCreatePermanentPlayerId();
            setPlayerId(permId);
            setCallsign(guestCallsign);
            try {
              localStorage.setItem('cg_fire_callsign_v1', guestCallsign);
            } catch {
              // Ignore storage quota errors
            }
            setEnteredApp(true);
            tryLockLandscape();
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Landscape Mobile Lobby Overlay */}
      {enteredApp && phase === 'lobby' && !hudEditorOpen && (
        <LobbyOverlay
          playerId={playerId}
          callsign={callsign}
          clan={clan}
          level={level}
          xp={xp}
          gold={gold}
          diamonds={diamonds}
          selectedHero={selectedHero}
          selectedVehicle={selectedVehicle}
          selectedSkin={selectedSkin}
          activeWeaponIdx={activeWeaponIdx}
          wardrobe={wardrobe}
          unclaimedMissionsCount={dailyMissions.filter((m) => m.progress >= m.target && !m.claimed).length}
          gameMode={gameMode}
          worldConfig={worldConfig}
          muted={muted}
          isFullscreen={isFullscreen}
          isSignedIn={Boolean(user)}
          signingIn={signingIn}
          userEmail={user?.email || null}
          authError={authError}
          profileVisible={profileVisible}
          matchHistory={matchHistory}
          statsLoading={statsLoading}
          friends={friends}
          incomingRequestsCount={incomingFriendReqs.length}
          onSignIn={() => void signInWithGoogle()}
          onLogout={() => {
            void logout();
            setEnteredApp(false);
          }}
          onOpenProfile={() => {
            audioFX.click();
            setProfileModalTab('profile');
            setProfileModalOpen(true);
          }}
          onOpenFriends={() => {
            audioFX.click();
            setProfileModalTab('friends');
            setProfileModalOpen(true);
          }}
          onOpenHudEditor={handleOpenHudEditor}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onSelectHero={handleSelectHero}
          onSelectVehicle={handleSelectVehicle}
          onSelectSkin={handleSelectSkin}
          onSelectWeapon={handleSelectWeapon}
          onUpdateWardrobe={handleUpdateWardrobe}
          onPreviewEmote={handlePreviewEmote}
          onOpenMissions={() => {
            audioFX.click();
            setDailyMissions(loadDailyMissions());
            setMissionsOpen(true);
          }}
          onSelectMode={handleSelectMode}
          onSelectMap={handleSelectMap}
          onUpdateWorldConfig={handleUpdateWorldConfig}
          onSaveWorld={() =>
            handleSaveWorldToSql(
              worldConfig,
              `Custom ${worldConfig.seed}`,
              `Procedural ${worldConfig.biome} mega-island forged by ${callsign}`
            )
          }
          onLobbyCameraMode={handleLobbyCameraMode}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenStatsOverview={() => {
            audioFX.click();
            setStatsOverviewOpen(true);
          }}
          onOpenAdmin={() => {
            audioFX.click();
            setAdminPanelOpen(true);
          }}
          onToggleDevMetrics={handleToggleDevMetrics}
          onStartMatch={handleStartMatch}
          globalAnnouncement={globalAnnouncement}
        />
      )}

      {/* Active Landscape Gameplay HUD (also shown in Custom HUD Editor preview from lobby) */}
      {(phase === 'playing' || phase === 'paused' || hudEditorOpen) && (
        <GameHud
          hud={hud}
          callsign={callsign}
          gold={gold}
          equippedEmotes={wardrobe.equippedEmotes}
          muted={muted}
          isFullscreen={isFullscreen}
          touchControlsVisible={settings.showTouchControls}
          touchHudOpacity={settings.touchHudOpacity}
          buttonScale={settings.buttonScale}
          controlPreset={settings.controlPreset}
          leftFireButton={settings.leftFireButton}
          hudLayoutState={hudLayoutState}
          isCustomizingHud={hudEditorOpen}
          damagePopups={damagePopups}
          killFeed={killFeed}
          activeKillstreak={activeKillstreak}
          toastMessage={toastMessage}
          liveDispatch={hudDispatchVisible ? latestDispatch : null}
          onBindMinimap={handleBindMinimap}
          onOpenTacticalMap={() => {
            if (hudEditorOpen) return;
            engineRef.current?.exitPointerLock();
            setTacticalMapOpen(true);
          }}
          onToggleAutoSprint={() => engineRef.current?.toggleAutoSprintLock()}
          onCallSupplyDrop={() => engineRef.current?.callTacticalSupplyDrop()}
          onTogglePause={() => {
            if (hudEditorOpen) return;
            setTacticalMapOpen(false);
            if (phase === 'playing') {
              engineRef.current?.setPaused(true);
              setPhase('paused');
            } else {
              handleResumeMatch();
            }
          }}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleTouchControls={() =>
            handleUpdateSettings({ ...settings, showTouchControls: !settings.showTouchControls })
          }
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHudEditor={handleOpenHudEditor}
          onChangeHudLayout={handleChangeHudLayout}
          onResetHudSlot={handleResetHudSlot}
          onSaveHudEditor={handleSaveHudEditor}
          onExitHudEditor={handleExitHudEditor}
          onSwitchWeapon={(i) => engineRef.current?.switchWeapon(i)}
          onReload={() => engineRef.current?.triggerReload()}
          onMedkit={() => engineRef.current?.useMedkit()}
          onDeployGloo={() => engineRef.current?.deployGlooWall()}
          onInteractLoot={() => engineRef.current?.interactNearbyLoot()}
          onSkipFlyby={() => engineRef.current?.skipIntroFlyby()}
          onSkipStaging={() => engineRef.current?.skipStagingCountdown()}
          onDeployParachute={() => engineRef.current?.deployParachute()}
          onTriggerLift={() => engineRef.current?.triggerLift()}
          onPickupGroundItem={(id, targetSlot) => {
            engineRef.current?.pickupGroundItemById(id, targetSlot);
          }}
          onDropWeaponSlot={(slotIdx) => engineRef.current?.dropWeaponSlot(slotIdx)}
          onSwapWeaponSlots={(a, b) => engineRef.current?.swapWeaponSlots(a, b)}
          onUseBackpackItem={(item: BackpackConsumable) => engineRef.current?.useBackpackItem(item)}
          onDropBackpackItem={(item) => engineRef.current?.dropBackpackItem(item)}
          onTriggerEmote={(emId) => engineRef.current?.triggerEmote(emId)}
          onToggleVehicle={() => engineRef.current?.toggleVehicle()}
          onJumpOrSpecial={() => engineRef.current?.triggerJumpOrSpecial()}
          onMobileHandbrake={(active) => engineRef.current?.setMobileHandbrake(active)}
          onMobileAltitude={(dir) => engineRef.current?.setMobileAltitude(dir)}
          onToggleAds={() => engineRef.current?.toggleAds()}
          onSetScope={(zoom) => engineRef.current?.setScopeZoom(zoom)}
          onSwitchSeat={(seatIdx) => engineRef.current?.switchVehicleSeat(seatIdx)}
          onBoardSquad={() => engineRef.current?.boardSquadInVehicle()}
          onCycleVehicleCam={() => engineRef.current?.cycleVehicleCameraMode()}
          onVehicleHorn={() => engineRef.current?.triggerVehicleHorn()}
          onCycleStance={(st) => engineRef.current?.cycleStance(st)}
          onMobileMove={(x, y) => engineRef.current?.setMobileMove(x, y)}
          onMobileFire={(down) => engineRef.current?.setMobileFire(down)}
          onApplyChoice={handleApplyNarrativeChoice}
          onDismissDispatch={() => setHudDispatchVisible(false)}
        />
      )}

      {/* Interactive Full-Screen Tactical Mega-Island Map */}
      <TacticalMapModal
        open={tacticalMapOpen && (phase === 'playing' || phase === 'paused') && !hudEditorOpen}
        getSnapshot={() => engineRef.current?.getTacticalMapSnapshot() ?? null}
        onSetWaypoint={(x, z) => engineRef.current?.setMapWaypoint(x, z)}
        onClearWaypoint={() => engineRef.current?.clearMapWaypoint()}
        onFastTravel={(mapId) => {
          setWorldConfig((prev) => ({ ...prev, mapId }));
          engineRef.current?.fastTravelToDistrict(mapId);
          if (phase === 'paused') handleResumeMatch();
        }}
        onCallSupplyDrop={() => engineRef.current?.callTacticalSupplyDrop()}
        supplyDropCooldown={hud.supplyDropCooldown}
        onClose={() => setTacticalMapOpen(false)}
      />

      {/* Pause Modal */}
      {phase === 'paused' && !hudEditorOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a14]/75 p-4">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-amber-500/40 bg-[#0b1222] p-4 text-center shadow-2xl sm:p-5">
            <h2 className="font-['Chakra_Petch'] text-xl font-bold tracking-widest text-amber-400 sm:text-2xl">
              MATCH PAUSED
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {getMapDef(worldConfig.mapId).name} • {hud.sector}
            </p>

            {/* Quick 9-District Fast-Travel Switcher on the Unified Mega-Map */}
            <div className="mt-3 text-left">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold tracking-wider text-amber-300">
                  FAST TRAVEL — ALL 9 DISTRICTS (1 UNIFIED MEGA-WORLD)
                </span>
                <button
                  type="button"
                  onClick={() => setTacticalMapOpen(true)}
                  className="rounded border border-cyan-500/50 bg-cyan-950/60 px-2 py-0.5 text-[10px] font-semibold text-cyan-200 transition hover:border-cyan-300"
                >
                  Open Full Map
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {GAME_MAPS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setWorldConfig((prev) => ({ ...prev, mapId: m.id }));
                      engineRef.current?.fastTravelToDistrict(m.id);
                      handleResumeMatch();
                    }}
                    className={`flex items-center gap-1.5 overflow-hidden rounded-md border p-1 text-left transition ${
                      worldConfig.mapId === m.id
                        ? 'border-amber-400 bg-amber-500/20'
                        : 'border-slate-800 bg-[#0f172a]'
                    }`}
                  >
                    <img
                      src={m.imageUrl}
                      alt={m.name}
                      loading="lazy"
                      decoding="async"
                      className="h-8 w-10 shrink-0 rounded object-cover"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-['Chakra_Petch'] text-[9px] font-bold text-slate-100 sm:text-[10px]">
                        {m.name}
                      </div>
                      <div className="truncate text-[8px] text-slate-400 sm:text-[9px]">{m.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleResumeMatch}
                className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-bold tracking-wider text-slate-950"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                RESUME MATCH
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-[#0f172a] px-3 py-2 text-[11px] font-bold text-amber-300"
                >
                  <Settings className="h-3.5 w-3.5" />
                  SETTINGS
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSettings({ ...settings, showTouchControls: !settings.showTouchControls })
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-[11px] font-bold text-slate-200"
                >
                  <Gamepad2 className="h-3.5 w-3.5 text-amber-300" />
                  TOUCH: {settings.showTouchControls ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioFX.click();
                    setAdminPanelOpen(true);
                  }}
                  className="flex items-center justify-center gap-1 rounded-lg border border-emerald-400/60 bg-emerald-500/20 px-2.5 py-2 text-[10px] font-bold tracking-wider text-emerald-200"
                >
                  <Lock className="h-3 w-3" />
                  APK
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleStartMatch}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-[11px] font-bold text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  RESTART
                </button>
                <button
                  type="button"
                  onClick={handleReturnLobby}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#090f1d] px-3 py-2 text-[11px] font-bold text-slate-300"
                >
                  <Home className="h-3.5 w-3.5" />
                  LOBBY
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3D Attacker-POV Killcam Broadcast Overlay */}
      {phase === 'ended' && killcamState?.active && (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between">
          {/* Top Broadcast Header */}
          <div className="flex items-center justify-between bg-gradient-to-b from-black/85 via-black/45 to-transparent px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center gap-1.5 rounded border border-rose-500/70 bg-rose-500/20 px-2.5 py-1 font-['Chakra_Petch'] text-xs font-bold tracking-widest text-rose-300">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                KILLCAM • ATTACKER POV
              </span>
              <div className="text-xs text-slate-200">
                <span className="font-bold text-amber-300">{killcamState.attackerName}</span>
                <span className="mx-1.5 text-slate-500">•</span>
                <span className="font-mono text-slate-300">{killcamState.attackerWeaponName}</span>
                {killcamState.isHeadshot && (
                  <span className="ml-2 rounded border border-rose-400/60 bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                    HEADSHOT
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.stopKillcamReplay()}
              className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-600 bg-[#0b1222]/90 px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-amber-400"
            >
              <X className="h-3.5 w-3.5" />
              EXIT KILLCAM
            </button>
          </div>

          {/* Center Crosshair Reticle Overlay */}
          <div className="flex items-center justify-center">
            <Crosshair className="h-7 w-7 text-rose-400/80" />
          </div>

          {/* Bottom Timeline & Playback Controls */}
          <div className="pointer-events-auto bg-gradient-to-t from-black/90 via-black/65 to-transparent px-4 py-3">
            <div className="mx-auto flex max-w-2xl items-center gap-2.5 rounded-xl border border-slate-700/80 bg-[#0b1222]/90 px-3 py-2">
              <button
                type="button"
                onClick={() => {
                  if (killcamState.currentTime >= killcamState.durationSec - 0.05) {
                    engineRef.current?.seekKillcamTime(0);
                    engineRef.current?.setKillcamPaused(false);
                  } else {
                    engineRef.current?.setKillcamPaused(!killcamState.paused);
                  }
                }}
                className="flex items-center gap-1 rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950"
              >
                {killcamState.paused ? <Play className="h-3.5 w-3.5 fill-slate-950" /> : <Pause className="h-3.5 w-3.5" />}
                {killcamState.paused ? 'PLAY' : 'PAUSE'}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setKillcamSpeed(killcamState.speed === 0.5 ? 1 : 0.5)}
                className={`rounded-md border px-2 py-1 font-mono text-[11px] font-bold ${
                  killcamState.speed === 0.5
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {killcamState.speed === 0.5 ? '0.5x SLOW' : '1.0x'}
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(0.5, killcamState.durationSec)}
                step={0.05}
                value={killcamState.currentTime}
                onChange={(e) => engineRef.current?.seekKillcamTime(Number(e.target.value))}
                className="h-1.5 flex-1 accent-rose-500"
              />
              <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                {killcamState.currentTime.toFixed(1)}s / {killcamState.durationSec.toFixed(1)}s
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Match End Modal */}
      {phase === 'ended' && matchResult && !killcamState?.active && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a14]/80 p-4">
          <div className="w-full max-w-md rounded-xl border border-amber-500/50 bg-[#0b1222] p-6 text-center shadow-2xl">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500/15 text-amber-400">
              <Trophy className="h-6 w-6" />
            </div>
            <h2
              className={`font-['Chakra_Petch'] text-3xl font-bold tracking-widest ${
                matchResult.victory ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {matchResult.victory ? 'BOOYAH!' : 'ELIMINATED'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {matchResult.mode} • {getMapDef(worldConfig.mapId).name} • {matchResult.sector}
            </p>

            <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg border border-slate-800 bg-[#080d18] p-3 font-mono text-xs">
              <div>
                <div className="text-[10px] text-slate-400">KILLS</div>
                <div className="text-lg font-bold text-rose-400 tabular-nums">{matchResult.kills}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">DAMAGE</div>
                <div className="text-lg font-bold text-emerald-400 tabular-nums">{matchResult.damageDealt}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">XP</div>
                <div className="text-lg font-bold text-cyan-300 tabular-nums">+{matchResult.xpEarned}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">GOLD</div>
                <div className="text-lg font-bold text-amber-300 tabular-nums">+{matchResult.goldEarned}</div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {!matchResult.victory && deathReplayId && (
                <button
                  type="button"
                  disabled={killcamLoading}
                  onClick={() => void handleLaunchKillcam()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/60 bg-rose-500/20 px-4 py-2.5 text-xs font-bold tracking-wider text-rose-200 transition hover:bg-rose-500/30 disabled:opacity-60"
                >
                  <Crosshair className="h-4 w-4" />
                  {killcamLoading
                    ? 'FETCHING SERVER KILLCAM...'
                    : `WATCH KILLCAM • ATTACKER POV (${matchResult.deathReplay?.attackerName || 'KILLER'})`}
                </button>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioFX.click();
                    setReplayModalOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-3 py-2.5 text-xs font-bold tracking-wider text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  <Film className="h-4 w-4" />
                  REPLAY ({matchResult.events?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioFX.click();
                    setStatsOverviewOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/12 px-3 py-2.5 text-xs font-bold tracking-wider text-amber-200 transition hover:bg-amber-500/22"
                >
                  <BarChart3 className="h-4 w-4" />
                  STATS
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleStartMatch}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-bold tracking-wider text-slate-950"
                >
                  <RotateCcw className="h-4 w-4" />
                  DROP AGAIN
                </button>
                <button
                  type="button"
                  onClick={handleReturnLobby}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold tracking-wider text-slate-100"
                >
                  <Home className="h-4 w-4" />
                  LOBBY
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <GameShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
