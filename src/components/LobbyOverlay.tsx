import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BarChart3,
  Camera,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Coins,
  Compass,
  Crosshair,
  Dices,
  FlaskConical,
  Gem,
  Layers,
  Lock,
  Mail,
  Map as MapIcon,
  Maximize2,
  Megaphone,
  Minimize2,
  Play,
  RefreshCw,
  Save,
  Search,
  Settings,
  Sliders,
  Sparkles,
  Sun,
  User as UserIcon,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BIOMES,
  HEROES,
  VEHICLES,
  WEAPON_SKINS,
  getHeroConfig,
  getVehicleConfig,
  getXpForNextLevel,
  type VehicleMobility,
} from '../game/config.ts';
import {
  ARMORS,
  ARSENAL_WEAPONS,
  BAGS,
  EMOTES,
  GLOO_WALL_SKINS,
  HELMETS,
  OUTFITS,
  getWeaponById,
  type PlayerWardrobe,
  type WeaponCategory,
} from '../game/catalog.ts';
import { GAME_MAPS, getMapDef, type GameMapId } from '../game/maps.ts';
import type { GameMode, LobbyCameraMode, WorldGenConfig } from '../game/ThreeEngine.ts';
import type {
  BiomeId,
  FriendWithPresence,
  HeroId,
  MatchRecordDoc,
  SkinId,
  VehicleId,
} from '../lib/firestoreStore.ts';
import { PlayerStatsPanel } from './PlayerStatsPanel.tsx';
import { ClanBadge } from './ClanBadge.tsx';
import { RankBadge } from './RankBadge.tsx';

type DockPanel = 'none' | 'vault' | 'arsenal' | 'preset' | 'world' | 'maps' | 'heroes' | 'garage' | 'stats';
type VaultSubTab = 'outfits' | 'helmets' | 'armors' | 'bags' | 'gloo' | 'emotes';
type GarageFilter = 'ALL' | VehicleMobility;

interface LoadoutPreset {
  id: string;
  name: string;
  role: string;
  accent: string;
  hero: HeroId;
  vehicle: VehicleId;
  skin: SkinId;
  outfitId: string;
  armorId: string;
  glooSkinId: string;
  weaponSlots: [string, string, string];
}

const CUSTOM_PRESETS_KEY = 'cg_fire_custom_presets_v1';

const CURATED_PRESETS: LoadoutPreset[] = [
  {
    id: 'bastar_assault',
    name: 'BASTAR RUSHER',
    role: 'ASSAULT',
    accent: '#f59e0b',
    hero: 'cyber_frost',
    vehicle: 'aero_p1',
    skin: 'dragon_gold',
    outfitId: 'outfit_bastar',
    armorId: 'armor_dragon',
    glooSkinId: 'gloo_gold',
    weaponSlots: ['ak47_dragon', 'mp40_cobra', 'daranti'],
  },
  {
    id: 'raipur_sniper',
    name: 'RAIPUR OVERWATCH',
    role: 'SNIPER',
    accent: '#38bdf8',
    hero: 'blossom_valkyrie',
    vehicle: 'helicopter',
    skin: 'cyber_neon',
    outfitId: 'outfit_arctic',
    armorId: 'armor_titan',
    glooSkinId: 'gloo_neon',
    weaponSlots: ['awm_titan', 'm4a1_cyber', 'daranti'],
  },
  {
    id: 'crimson_tank',
    name: 'CRIMSON JUGGERNAUT',
    role: 'HEAVY TANK',
    accent: '#ef4444',
    hero: 'crimson_titan',
    vehicle: 'dumper',
    skin: 'crimson_fury',
    outfitId: 'outfit_sherwani',
    armorId: 'armor_royal',
    glooSkinId: 'gloo_magma',
    weaponSlots: ['m249_saw', 'm1887_blaze', 'daranti'],
  },
  {
    id: 'cosmic_ufo',
    name: 'COSMIC INTERCEPTOR',
    role: 'AERIAL UFO',
    accent: '#22d3ee',
    hero: 'alien_nova',
    vehicle: 'ufo_saucer',
    skin: 'cyber_neon',
    outfitId: 'outfit_cyber',
    armorId: 'armor_titan',
    glooSkinId: 'gloo_neon',
    weaponSlots: ['groza_bastar', 'vector_dual', 'daranti'],
  },
  {
    id: 'khet_harvester',
    name: 'KHET HARVEST KING',
    role: 'FARMING OPS',
    accent: '#84cc16',
    hero: 'maya_mechanic',
    vehicle: 'harvester',
    skin: 'dragon_gold',
    outfitId: 'outfit_kisan',
    armorId: 'armor_jungle',
    glooSkinId: 'gloo_bamboo',
    weaponSlots: ['scar_titan', 'spas12_reaper', 'daranti'],
  },
  {
    id: 'monsoon_marine',
    name: 'MONSOON RECON',
    role: 'STEALTH OPS',
    accent: '#ec4899',
    hero: 'sakura_rose',
    vehicle: 'boat',
    skin: 'matte',
    outfitId: 'outfit_ghillie',
    armorId: 'armor_lv3',
    glooSkinId: 'gloo_jungle',
    weaponSlots: ['val_silent', 'kar98k_bastar', 'daranti'],
  },
];

const GALLERY_TABS: { id: Exclude<DockPanel, 'none' | 'stats'>; label: string }[] = [
  { id: 'vault', label: 'VAULT' },
  { id: 'arsenal', label: 'WEAPONS' },
  { id: 'preset', label: 'PRESET' },
  { id: 'world', label: 'LAB' },
  { id: 'maps', label: 'MAPS' },
  { id: 'heroes', label: 'HEROES' },
  { id: 'garage', label: 'GARAGE' },
];

const BIOME_GRADIENTS: Record<BiomeId, string> = {
  canyon_gold: 'linear-gradient(135deg, #78350f 0%, #d97706 55%, #1c1917 100%)',
  monsoon_lush: 'linear-gradient(135deg, #064e3b 0%, #10b981 55%, #0f172a 100%)',
  ember_dusk: 'linear-gradient(135deg, #4c1d95 0%, #ea580c 55%, #0f172a 100%)',
  night_ops: 'linear-gradient(135deg, #0c4a6e 0%, #1e1b4b 55%, #020617 100%)',
};

function loadCustomPresets(): Array<LoadoutPreset | null> {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [null, null, null];
    const parsed = JSON.parse(raw) as Array<LoadoutPreset | null>;
    return [parsed[0] || null, parsed[1] || null, parsed[2] || null];
  } catch {
    return [null, null, null];
  }
}

interface LobbyOverlayProps {
  playerId: string;
  callsign: string;
  clan: string;
  level: number;
  xp: number;
  gold: number;
  diamonds: number;
  selectedHero: HeroId;
  selectedVehicle: VehicleId;
  selectedSkin: SkinId;
  activeWeaponIdx: number;
  wardrobe: PlayerWardrobe;
  unclaimedMissionsCount: number;
  gameMode: GameMode;
  worldConfig: WorldGenConfig;
  muted: boolean;
  isFullscreen: boolean;
  isSignedIn: boolean;
  signingIn: boolean;
  userEmail: string | null;
  authError: string | null;
  profileVisible: boolean;
  matchHistory: MatchRecordDoc[];
  statsLoading: boolean;
  friends: FriendWithPresence[];
  incomingRequestsCount: number;
  onSignIn: () => void;
  onLogout: () => void;
  onOpenProfile: () => void;
  onOpenFriends: () => void;
  onOpenHudEditor: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onSelectHero: (id: HeroId) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onSelectSkin: (id: SkinId) => void;
  onSelectWeapon: (idx: number) => void;
  onUpdateWardrobe: (next: PlayerWardrobe) => void;
  onPreviewEmote: (emoteId: string) => void;
  onOpenMissions: () => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectMap: (mapId: GameMapId) => void;
  onUpdateWorldConfig: (cfg: WorldGenConfig) => void;
  onSaveWorld: () => Promise<void>;
  onLobbyCameraMode: (mode: LobbyCameraMode) => void;
  onOpenSettings: () => void;
  onOpenStatsOverview: () => void;
  onOpenAdmin: () => void;
  onToggleDevMetrics: () => void;
  onStartMatch: () => void;
  globalAnnouncement?: string;
}

const BIOME_LIST: BiomeId[] = ['canyon_gold', 'monsoon_lush', 'ember_dusk', 'night_ops'];
const WEAPON_CATS: Array<'ALL' | WeaponCategory> = [
  'ALL',
  'AR',
  'SMG',
  'SNIPER',
  'DMR',
  'SHOTGUN',
  'LMG',
  'PISTOL',
  'SPECIAL',
  'FARMING',
];

export const LobbyOverlay: React.FC<LobbyOverlayProps> = ({
  playerId,
  callsign,
  clan,
  level,
  xp,
  gold,
  diamonds,
  selectedHero,
  selectedVehicle,
  selectedSkin,
  activeWeaponIdx,
  wardrobe,
  unclaimedMissionsCount,
  gameMode,
  worldConfig,
  muted,
  isFullscreen,
  isSignedIn,
  signingIn,
  authError,
  profileVisible,
  matchHistory,
  statsLoading,
  friends,
  incomingRequestsCount,
  onSignIn,
  onOpenProfile,
  onOpenFriends,
  onOpenHudEditor,
  onToggleMute,
  onToggleFullscreen,
  onSelectHero,
  onSelectVehicle,
  onSelectSkin,
  onSelectWeapon,
  onUpdateWardrobe,
  onPreviewEmote,
  onOpenMissions,
  onSelectMode,
  onSelectMap,
  onUpdateWorldConfig,
  onSaveWorld,
  onLobbyCameraMode,
  onOpenSettings,
  onOpenStatsOverview,
  onOpenAdmin,
  onToggleDevMetrics,
  onStartMatch,
  globalAnnouncement,
}) => {
  const [openDock, setOpenDock] = useState<DockPanel>('none');
  const [lobbyCam, setLobbyCam] = useState<LobbyCameraMode>('hero');
  const [emoteMenuOpen, setEmoteMenuOpen] = useState(false);
  const [emoteCycleIdx, setEmoteCycleIdx] = useState(0);
  const [friendsRailOpen, setFriendsRailOpen] = useState(false);
  const [savingWorld, setSavingWorld] = useState(false);
  const [weaponCat, setWeaponCat] = useState<'ALL' | WeaponCategory>('ALL');
  const [weaponQuery, setWeaponQuery] = useState('');
  const [equipSlot, setEquipSlot] = useState<0 | 1 | 2>(0);
  const [vaultTab, setVaultTab] = useState<VaultSubTab>('outfits');
  const [garageFilter, setGarageFilter] = useState<GarageFilter>('ALL');
  const [customPresets, setCustomPresets] = useState<Array<LoadoutPreset | null>>(() => loadCustomPresets());
  const [appliedPresetId, setAppliedPresetId] = useState<string | null>(null);

  // Hidden Dev Metrics long-press detection on the Lobby Settings button (650ms hold)
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleSettingsPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    longPressTriggeredRef.current = false;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      longPressTimerRef.current = null;
      onToggleDevMetrics();
    }, 650);
  };

  const handleSettingsPointerUp = () => {
    clearLongPress();
    if (!longPressTriggeredRef.current) {
      onOpenSettings();
    }
  };

  const handleSettingsKeyClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) {
      onOpenSettings();
    }
  };

  const heroCfg = getHeroConfig(selectedHero);
  const vehCfg = getVehicleConfig(selectedVehicle);
  const activeMap = getMapDef(worldConfig.mapId);
  const xpNeeded = getXpForNextLevel(level);
  const xpPct = Math.min(100, Math.round((xp / xpNeeded) * 100));

  const filteredWeapons = useMemo(() => {
    const q = weaponQuery.trim().toLowerCase();
    return ARSENAL_WEAPONS.filter((w) => {
      if (weaponCat !== 'ALL' && w.category !== weaponCat) return false;
      if (q && !w.name.toLowerCase().includes(q) && !w.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [weaponCat, weaponQuery]);

  const filteredVehicles = useMemo(() => {
    if (garageFilter === 'ALL') return VEHICLES;
    return VEHICLES.filter((v) => v.mobility === garageFilter);
  }, [garageFilter]);

  const changeLobbyCam = (mode: LobbyCameraMode) => {
    setLobbyCam(mode);
    onLobbyCameraMode(mode);
  };

  const cycleBiome = () => {
    const idx = BIOME_LIST.indexOf(worldConfig.biome);
    const nextBiome = BIOME_LIST[(idx + 1) % BIOME_LIST.length];
    onUpdateWorldConfig({ ...worldConfig, biome: nextBiome });
  };

  const cycleGameMode = () => {
    const order: GameMode[] = ['BR', 'BLITZ', 'OPENWORLD'];
    const next = order[(order.indexOf(gameMode) + 1) % order.length];
    onSelectMode(next);
  };

  const selectNav = (panel: DockPanel) => {
    const next = openDock === panel ? 'none' : panel;
    setOpenDock(next);
    setEmoteMenuOpen(false);
    changeLobbyCam(next === 'garage' ? 'garage' : 'hero');
  };

  const switchGalleryTab = (panel: Exclude<DockPanel, 'none' | 'stats'>) => {
    setOpenDock(panel);
    setEmoteMenuOpen(false);
    changeLobbyCam(panel === 'garage' ? 'garage' : 'hero');
  };

  const applyPresetLoadout = (preset: LoadoutPreset) => {
    onSelectHero(preset.hero);
    onSelectVehicle(preset.vehicle);
    onSelectSkin(preset.skin);
    onUpdateWardrobe({
      ...wardrobe,
      outfitId: preset.outfitId,
      armorId: preset.armorId,
      glooSkinId: preset.glooSkinId,
      weaponSlots: [...preset.weaponSlots] as [string, string, string],
    });
    setAppliedPresetId(preset.id);
  };

  const saveCustomPresetSlot = (slotIndex: number) => {
    const nextSlot: LoadoutPreset = {
      id: `custom_${slotIndex}`,
      name: `MY PRESET #${slotIndex + 1}`,
      role: 'CUSTOM',
      accent: '#22d3ee',
      hero: selectedHero,
      vehicle: selectedVehicle,
      skin: selectedSkin,
      outfitId: wardrobe.outfitId,
      armorId: wardrobe.armorId,
      glooSkinId: wardrobe.glooSkinId,
      weaponSlots: [...wardrobe.weaponSlots] as [string, string, string],
    };
    const next = [...customPresets];
    next[slotIndex] = nextSlot;
    setCustomPresets(next);
    setAppliedPresetId(nextSlot.id);
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const randomizeSeed = () => {
    const prefixes = ['BASTAR', 'KOTA', 'RAIPUR', 'INDRA', 'MAHANADI', 'AMAZON', 'KHET'];
    const p = prefixes[Math.floor(Math.random() * prefixes.length)];
    const code = Math.floor(100 + Math.random() * 900);
    onUpdateWorldConfig({ ...worldConfig, seed: `${p}-${code}` });
  };

  const equipWeaponToSlot = (weaponId: string) => {
    const nextSlots = [...wardrobe.weaponSlots] as [string, string, string];
    nextSlots[equipSlot] = weaponId;
    onUpdateWardrobe({ ...wardrobe, weaponSlots: nextSlots });
    onSelectWeapon(equipSlot);
  };

  const slotWeapons = [
    getWeaponById(wardrobe.weaponSlots[0]),
    getWeaponById(wardrobe.weaponSlots[1]),
    getWeaponById(wardrobe.weaponSlots[2]),
  ];

  const onlineFriendsCount = friends.filter((f) => f.online).length;
  const modeLabel =
    gameMode === 'BR' ? 'BR-RANKED' : gameMode === 'BLITZ' ? 'BLITZ ARENA' : 'OPEN WORLD';

  const triggerFeaturedEmote = () => {
    const pool = wardrobe.equippedEmotes.length > 0 ? wardrobe.equippedEmotes : EMOTES.map((e) => e.id);
    const id = pool[emoteCycleIdx % pool.length];
    setEmoteCycleIdx((i) => (i + 1) % pool.length);
    onPreviewEmote(id);
  };

  const MAP_GRID_ORDER: GameMapId[] = [
    'mill',
    'peak_manor',
    'power_plant',
    'factory',
    'clock_tower',
    'coastal_base',
    'shipwreck_canyon',
    'flooded_depot',
    'rim_nam',
  ];

  return (
    <div className="mobile-safe-area pointer-events-none fixed inset-0 z-20 flex w-full max-w-full flex-col justify-between overflow-hidden px-2 py-2 sm:px-4 sm:py-3">
      {/* ==================== TOP COMMAND BAR ==================== */}
      <header className="pointer-events-auto flex w-full shrink-0 items-center justify-between gap-2">
        {/* Top-Left: Operator Identity Card with RankBadge + Unboxed Currency Readouts */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {profileVisible ? (
            <button
              type="button"
              onClick={onOpenProfile}
              title={`Open Player Profile (${playerId})`}
              className="group flex min-w-0 items-center gap-2.5 rounded-lg border border-slate-700/80 bg-[#090e1a]/92 px-2.5 py-1.5 text-left shadow-lg transition hover:border-amber-400/70 sm:px-3"
            >
              <RankBadge level={level} variant="inline" />
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5">
                  <ClanBadge clan={clan} compact showTag={false} />
                  <span className="max-w-[96px] truncate font-['Chakra_Petch'] text-xs font-bold tracking-wide text-slate-50 sm:max-w-[140px] sm:text-sm">
                    {callsign}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400">
                  <span className="max-w-[84px] truncate font-mono">{clan || playerId}</span>
                  <span className="hidden h-1 w-14 overflow-hidden rounded-full bg-slate-800 md:inline-block">
                    <span className="block h-full bg-amber-400" style={{ width: `${xpPct}%` }} />
                  </span>
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenProfile}
              title="Open Player Profile"
              aria-label="Open Player Profile"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-[#090e1a]/92 text-slate-200 transition hover:border-amber-400 hover:text-amber-300"
            >
              <UserIcon className="h-4 w-4" />
            </button>
          )}

          {/* Unboxed Tabular Currency Figures */}
          <div className="hidden items-center gap-3 rounded-lg border border-slate-800/90 bg-[#090e1a]/88 px-3 py-2 text-xs shadow-md sm:flex">
            <button
              type="button"
              onClick={() => selectNav('arsenal')}
              className="flex items-center gap-1.5 font-mono font-semibold text-slate-100 tabular-nums transition hover:text-amber-300"
            >
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span>{gold.toLocaleString()}</span>
            </button>
            <span className="h-3.5 w-px bg-slate-800" />
            <button
              type="button"
              onClick={() => selectNav('vault')}
              className="flex items-center gap-1.5 font-mono font-semibold text-slate-100 tabular-nums transition hover:text-cyan-300"
            >
              <Gem className="h-3.5 w-3.5 text-cyan-400" />
              <span>{diamonds.toLocaleString()}</span>
            </button>
            <span className="h-3.5 w-px bg-slate-800" />
            <button
              type="button"
              disabled={signingIn}
              onClick={isSignedIn ? onOpenProfile : onSignIn}
              title={isSignedIn ? 'Cloud Synced — Account' : 'Sign in with Google to Cloud Sync'}
              className={`flex items-center gap-1 text-[11px] font-medium transition ${
                isSignedIn ? 'text-emerald-300 hover:text-emerald-200' : 'text-slate-300 hover:text-amber-300'
              }`}
            >
              <Cloud className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{isSignedIn ? 'Synced' : 'Sign In'}</span>
            </button>
          </div>
        </div>

        {/* Center Brand Emblem (Desktop only) */}
        <div className="hidden select-none flex-col items-center lg:flex">
          <div className="font-['Chakra_Petch'] text-base font-black tracking-[0.2em] text-white drop-shadow">
            CG <span className="text-amber-400">FIRE</span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className="h-[2px] w-4 bg-orange-500" />
            <span className="font-['Chakra_Petch'] text-[9px] font-bold tracking-[0.3em] text-slate-300">
              INDIA
            </span>
            <span className="h-[2px] w-4 bg-emerald-500" />
          </div>
        </div>

        {/* Top-Right: Clean Utility Action Strip */}
        <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-800/90 bg-[#090e1a]/90 p-1 shadow-lg">
          <button
            type="button"
            onClick={onOpenStatsOverview}
            title="Combat Stats Overview"
            aria-label="Combat Stats Overview"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-800 hover:text-amber-300"
          >
            <BarChart3 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenFriends}
            title="Squad & Friends"
            aria-label="Squad & Friends"
            className="relative flex h-8 w-8 items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-800 hover:text-cyan-300"
          >
            <Users className="h-4 w-4" />
            {incomingRequestsCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-rose-500 px-0.5 font-mono text-[8px] font-bold text-white">
                {incomingRequestsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMissions}
            title="Daily Missions"
            aria-label="Daily Missions"
            className="relative flex h-8 w-8 items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-800 hover:text-amber-300"
          >
            <Mail className="h-4 w-4" />
            {unclaimedMissionsCount > 0 && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenHudEditor}
            title="Customize Controls & HUD"
            aria-label="Customize Controls & HUD"
            className="hidden h-8 w-8 items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-800 hover:text-amber-300 sm:flex"
          >
            <Sliders className="h-4 w-4" />
          </button>

          <button
            type="button"
            onPointerDown={handleSettingsPointerDown}
            onPointerUp={handleSettingsPointerUp}
            onPointerLeave={clearLongPress}
            onPointerCancel={clearLongPress}
            onContextMenu={(e) => e.preventDefault()}
            onClick={handleSettingsKeyClick}
            aria-label="Game Settings"
            title="Game Settings"
            className="flex h-8 w-8 select-none items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-800 hover:text-amber-300"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-800"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="hidden h-8 w-8 items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-800 hover:text-cyan-300 sm:flex"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4 text-cyan-300" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            title="Admin Panel & Android APK"
            className="ml-0.5 flex h-8 items-center gap-1 whitespace-nowrap rounded-md border border-amber-400/50 bg-amber-500/15 px-2 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider text-amber-200 transition hover:bg-amber-500/25"
          >
            <Lock className="h-3 w-3 shrink-0" />
            <span className="hidden sm:inline">APK</span>
          </button>
        </div>
      </header>

      {globalAnnouncement && (
        <div className="pointer-events-auto mx-auto mt-1.5 flex max-w-xl shrink-0 items-center gap-2 rounded-md border border-amber-400/50 bg-[#120d05]/95 px-3 py-1 text-[11px] font-medium text-amber-200 shadow-lg">
          <Megaphone className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span className="truncate">{globalAnnouncement}</span>
        </div>
      )}

      {authError && (
        <div className="pointer-events-auto self-end rounded-md border border-rose-500/45 bg-rose-950/92 px-2.5 py-1 text-[10px] text-rose-200">
          {authError}
        </div>
      )}

      {/* ==================== UNOBSTRUCTED 3D CENTER STAGE + EDGE CONTROLS ==================== */}
      {openDock === 'none' ? (
        <>
          <div className="my-auto flex min-h-0 flex-1 items-center justify-between gap-2 py-2">
            {/* LEFT EDGE: Compact 3D Stage Camera, Biome & Emote Control Strip */}
            <div className="pointer-events-auto flex flex-col gap-1.5">
              <div className="flex flex-col gap-1 rounded-lg border border-slate-800/90 bg-[#090e1a]/88 p-1 shadow-xl">
                <div className="flex items-center justify-center py-0.5 text-[9px] font-semibold tracking-wider text-slate-500 uppercase">
                  <Camera className="h-3 w-3" />
                </div>
                {(
                  [
                    { id: 'hero', label: 'Hero' },
                    { id: 'wide', label: 'Wide' },
                    { id: 'garage', label: 'Ride' },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => changeLobbyCam(cam.id)}
                    className={`rounded px-2 py-1 text-[10px] font-semibold transition ${
                      lobbyCam === cam.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={triggerFeaturedEmote}
                title="Preview Hero Emote"
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-800/90 bg-[#090e1a]/88 px-2 py-2 text-[10px] font-semibold text-amber-300 shadow-lg transition hover:border-amber-400/60 hover:text-amber-200 active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Emote</span>
              </button>

              <button
                type="button"
                onClick={cycleBiome}
                title={`Atmosphere: ${BIOMES[worldConfig.biome].name} — Click to cycle`}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-800/90 bg-[#090e1a]/88 px-2 py-2 text-[10px] font-semibold text-cyan-300 shadow-lg transition hover:border-cyan-400/60 hover:text-cyan-200 active:scale-95"
              >
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sky</span>
              </button>
            </div>

            {/* RIGHT EDGE: Compact Loadout Readout + Collapsible Friends Rail */}
            <div className="pointer-events-auto flex flex-col items-end gap-2">
              {/* Minimalist Loadout Summary (zero-pill, crisp typography) */}
              <div className="hidden w-48 flex-col gap-1.5 rounded-lg border border-slate-800/90 bg-[#090e1a]/88 p-2.5 text-right shadow-xl md:flex [@media(max-height:460px)]:hidden">
                <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-slate-100">
                  {heroCfg.name}
                </div>
                <div className="text-[10px] text-amber-300/90">{heroCfg.perk}</div>
                <div className="mt-1 space-y-1 border-t border-slate-800/90 pt-1.5 text-[10px] text-slate-400">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Primary</span>
                    <span className="truncate font-mono text-slate-200">{slotWeapons[0].name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Vehicle</span>
                    <span className="truncate font-mono text-slate-200">{vehCfg.name}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Biome</span>
                    <span className="truncate font-mono text-cyan-300">{BIOMES[worldConfig.biome].name}</span>
                  </div>
                </div>
              </div>

              {/* Collapsible Squad / Friends Rail */}
              {friendsRailOpen ? (
                <div className="flex w-44 flex-col overflow-hidden rounded-lg border border-slate-800/90 bg-[#090e1a]/92 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 px-2.5 py-1.5">
                    <span className="text-[10px] font-semibold text-slate-300 tabular-nums">
                      Squad · {onlineFriendsCount} online
                    </span>
                    <button
                      type="button"
                      onClick={() => setFriendsRailOpen(false)}
                      aria-label="Collapse squad panel"
                      className="text-slate-400 hover:text-white"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex max-h-36 flex-col gap-1 overflow-y-auto p-1.5">
                    {friends.length > 0 ? (
                      friends.slice(0, 5).map((f) => (
                        <button
                          key={f.friendUid}
                          type="button"
                          onClick={onOpenFriends}
                          className="flex items-center justify-between gap-1.5 rounded px-1.5 py-1 text-left text-[10px] transition hover:bg-slate-800/80"
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                f.online ? 'bg-emerald-400' : 'bg-slate-600'
                              }`}
                            />
                            <span className="truncate text-slate-200">{f.liveCallsign}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[9px] text-slate-500">
                            {f.online ? f.statusText : 'OFF'}
                          </span>
                        </button>
                      ))
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenFriends}
                        className="flex items-center justify-center gap-1.5 rounded border border-dashed border-slate-700 py-2 text-[10px] text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Add Squadmates
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFriendsRailOpen(true)}
                  aria-label="Expand squad roster"
                  className="flex items-center gap-1.5 rounded-lg border border-slate-800/90 bg-[#090e1a]/88 px-2.5 py-2 text-[10px] font-semibold text-slate-200 shadow-lg transition hover:border-cyan-400/60"
                >
                  <ChevronLeft className="h-3.5 w-3.5 text-slate-400" />
                  <Users className="h-3.5 w-3.5 text-cyan-300" />
                  <span className="font-mono tabular-nums">{onlineFriendsCount}/{friends.length}</span>
                </button>
              )}
            </div>
          </div>

          {/* ==================== UNIFIED BOTTOM COMMAND DOCK ==================== */}
          <div className="pointer-events-auto flex w-full shrink-0 flex-col-reverse gap-2 lg:flex-row lg:items-end lg:justify-between">
            {/* Bottom-Left: Sleek Single-Elevation Armory & World Dock */}
            <nav
              aria-label="Lobby navigation"
              className="no-scrollbar flex items-center gap-0.5 overflow-x-auto rounded-lg border border-slate-800/90 bg-[#090e1a]/92 p-1 shadow-xl"
            >
              {(
                [
                  { id: 'maps', label: 'Maps', icon: MapIcon },
                  { id: 'heroes', label: 'Heroes', icon: UserIcon },
                  { id: 'arsenal', label: 'Weapons', icon: Crosshair },
                  { id: 'vault', label: 'Vault', icon: Archive },
                  { id: 'garage', label: 'Garage', icon: Car },
                  { id: 'preset', label: 'Presets', icon: Layers },
                  { id: 'world', label: 'Lab', icon: FlaskConical },
                  { id: 'stats', label: 'Career', icon: BarChart3 },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectNav(item.id)}
                    className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 font-['Chakra_Petch'] text-[11px] font-bold tracking-wider text-slate-200 transition hover:bg-slate-800/90 hover:text-amber-300 sm:px-3"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Bottom-Right: Emote Wheel Popover + Mission Drop Selector + Primary DEPLOY CTA */}
            <div className="flex flex-col items-end gap-1.5">
              {emoteMenuOpen && (
                <div className="flex max-w-xs flex-wrap justify-end gap-1 rounded-lg border border-slate-700 bg-[#090e1a]/96 p-2 shadow-2xl">
                  {wardrobe.equippedEmotes.slice(0, 6).map((emId) => {
                    const em = EMOTES.find((e) => e.id === emId) || EMOTES[0];
                    return (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => onPreviewEmote(em.id)}
                        className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] font-semibold text-slate-200 transition hover:border-amber-400 hover:text-amber-200"
                      >
                        {em.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex w-full items-stretch gap-2 lg:w-auto">
                {/* Mission Mode + Active District Card */}
                <div className="flex min-w-0 flex-1 items-stretch overflow-hidden rounded-lg border border-slate-700/80 bg-[#090e1a]/92 shadow-xl lg:w-64 lg:flex-initial">
                  <button
                    type="button"
                    onClick={() => selectNav('maps')}
                    className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left transition hover:bg-slate-800/70"
                  >
                    <Compass className="h-4 w-4 shrink-0 text-amber-400" />
                    <div className="min-w-0 leading-tight">
                      <div className="truncate font-['Chakra_Petch'] text-xs font-bold tracking-wider text-white">
                        {activeMap.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                        <span className="font-semibold text-amber-300">{modeLabel}</span>
                        <span>·</span>
                        <span className="truncate">{activeMap.tag}</span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={cycleGameMode}
                    title="Cycle Match Mode (BR / Blitz / Open World)"
                    className="flex items-center justify-center border-l border-slate-800 px-2.5 text-[10px] font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-amber-300"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Quick Emote Picker Toggle */}
                <button
                  type="button"
                  onClick={() => setEmoteMenuOpen((v) => !v)}
                  title="Emotes & Weapon Slot"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border font-['Chakra_Petch'] text-sm font-bold shadow-lg transition ${
                    emoteMenuOpen
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700/80 bg-[#090e1a]/92 text-slate-200 hover:border-amber-400/70 hover:text-amber-300'
                  }`}
                >
                  {activeWeaponIdx + 1}
                </button>

                {/* High-Contrast Primary DEPLOY CTA */}
                <button
                  type="button"
                  onClick={onStartMatch}
                  className="flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-6 font-['Chakra_Petch'] text-sm font-black tracking-[0.16em] text-slate-950 shadow-[0_6px_24px_rgba(251,191,36,0.32)] transition hover:bg-amber-300 active:scale-[0.98] sm:px-8 sm:text-base"
                >
                  <Play className="h-4 w-4 fill-slate-950" />
                  DEPLOY
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ==================== UNIFIED 7-CATEGORY VISUAL GALLERY DRAWER ==================== */
        <div className="pointer-events-auto mx-auto flex max-h-[70dvh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-slate-700/90 bg-[#080e1c]/96 shadow-2xl sm:max-h-[62dvh]">
          {/* Top Gallery Header with Persistent 7-Tab Gallery Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800 bg-[#0b1325] px-3 py-2">
            <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
              {openDock !== 'stats' ? (
                GALLERY_TABS.map((gt) => (
                  <button
                    key={gt.id}
                    type="button"
                    onClick={() => switchGalleryTab(gt.id)}
                    className={`shrink-0 rounded-md px-3 py-1.5 font-['Chakra_Petch'] text-[10px] font-bold tracking-wider transition ${
                      openDock === gt.id
                        ? 'bg-amber-400 text-slate-950 shadow'
                        : 'bg-[#0e172c] text-slate-300 hover:bg-slate-800 hover:text-amber-200'
                    }`}
                  >
                    {gt.label}
                  </button>
                ))
              ) : (
                <span className="font-['Chakra_Petch'] text-xs font-bold tracking-[0.14em] text-amber-300">
                  CAREER ANALYTICS &amp; MATCH HISTORY
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpenDock('none');
                changeLobbyCam('hero');
              }}
              aria-label="Close gallery"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-amber-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-y-auto p-3">
            {/* ==================== 1. MAPS GALLERY (INTERACTIVE 3x3 MEGA-ISLAND + 9 DISTRICTS) ==================== */}
            {openDock === 'maps' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'BR', label: 'BR-Ranked · 100P' },
                        { id: 'BLITZ', label: 'Blitz Arena · Fast' },
                        { id: 'OPENWORLD', label: 'Open World · Free Roam' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectMode(m.id)}
                        className={`rounded-md border px-3 py-1.5 font-['Chakra_Petch'] text-[11px] font-bold tracking-wider transition ${
                          gameMode === m.id
                            ? 'border-amber-300 bg-amber-400 text-slate-950'
                            : 'border-slate-700 bg-[#0d1527] text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Drop Zone: <span className="font-semibold text-amber-300">{activeMap.name}</span> · {activeMap.tag}
                  </div>
                </div>

                {/* Geographic 3x3 Interactive Island Grid + Selected District Preview */}
                <div className="grid gap-3 md:grid-cols-12">
                  <div className="rounded-lg border border-slate-800 bg-[#061224] p-2.5 md:col-span-5">
                    <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-slate-400">
                      <span>UNIFIED 1.28 KM² MEGA-ISLAND GRID</span>
                      <span className="font-mono text-cyan-300">9 SECTORS</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {MAP_GRID_ORDER.map((id) => {
                        const dm = getMapDef(id);
                        const selected = worldConfig.mapId === dm.id;
                        return (
                          <button
                            key={dm.id}
                            type="button"
                            onClick={() => onSelectMap(dm.id)}
                            className={`flex flex-col justify-between rounded border px-2 py-2 text-left transition ${
                              selected
                                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                : 'border-slate-800 bg-[#0c1a30] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <span className="font-mono text-[8px] text-slate-400">{dm.tag}</span>
                            <span className="mt-0.5 truncate font-['Chakra_Petch'] text-[10px] font-bold">
                              {dm.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Lazy-Loaded District Gallery Cards */}
                  <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 md:col-span-7 md:grid md:grid-cols-3">
                    {GAME_MAPS.map((m) => {
                      const selected = worldConfig.mapId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onSelectMap(m.id)}
                          className={`group w-40 shrink-0 snap-start overflow-hidden rounded-md border text-left transition md:w-auto ${
                            selected
                              ? 'border-amber-400 bg-amber-500/15'
                              : 'border-slate-800 bg-[#0d1527] hover:border-slate-600'
                          }`}
                        >
                          <div
                            className="relative h-16 w-full overflow-hidden"
                            style={{ background: BIOME_GRADIENTS[m.defaultBiome] }}
                          >
                            <img
                              src={m.imageUrl}
                              alt={m.name}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#080e1c] via-transparent to-transparent" />
                            {selected && (
                              <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                          <div className="px-2 py-1.5">
                            <div className="truncate font-['Chakra_Petch'] text-[10.5px] font-bold text-slate-100">
                              {m.name}
                            </div>
                            <div className="truncate text-[9px] text-slate-400">{m.subtitle}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== 2. HEROES GALLERY (12 OPERATORS) ==================== */}
            {openDock === 'heroes' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-['Chakra_Petch'] font-bold tracking-wider text-cyan-300">
                    HEROES GALLERY ({HEROES.length} OPERATORS)
                  </span>
                  <span className="truncate font-mono text-[9px] text-amber-300">
                    ACTIVE: {heroCfg.name} — {heroCfg.perk}
                  </span>
                </div>
                <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 lg:grid-cols-4">
                  {HEROES.map((h) => {
                    const selected = selectedHero === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => onSelectHero(h.id)}
                        className={`w-44 shrink-0 snap-start overflow-hidden rounded-md border text-left transition sm:w-auto ${
                          selected
                            ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                            : 'border-slate-800 bg-[#0d1527] hover:border-slate-600'
                        }`}
                      >
                        <div
                          className="relative flex h-12 items-center justify-between px-2.5"
                          style={{
                            background: `linear-gradient(125deg, ${h.color}38 0%, #091021 90%)`,
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/20 bg-black/45"
                              style={{ color: h.color }}
                            >
                              <UserIcon className="h-4 w-4" />
                            </span>
                            <span
                              className="rounded bg-black/60 px-1.5 py-0.5 font-mono text-[8px] font-extrabold tracking-wider"
                              style={{ color: h.color }}
                            >
                              {h.tag}
                            </span>
                          </div>
                          {selected && (
                            <span className="rounded bg-cyan-400 px-1.5 py-0.5 font-mono text-[7.5px] font-black text-slate-950">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="p-2">
                          <div className="truncate font-['Chakra_Petch'] text-[11px] font-extrabold text-white">
                            {h.name}
                          </div>
                          <div className="mt-0.5 truncate text-[8.5px] text-slate-300">{h.perk}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== 3. WEAPONS GALLERY (104+ ARSENAL) ==================== */}
            {openDock === 'arsenal' && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {([0, 1, 2] as const).map((sIdx) => {
                      const sw = slotWeapons[sIdx];
                      const active = equipSlot === sIdx;
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => {
                            setEquipSlot(sIdx);
                            onSelectWeapon(sIdx);
                          }}
                          className={`rounded border px-2 py-0.5 text-left transition ${
                            active
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-700 bg-[#0d1527] text-slate-300'
                          }`}
                        >
                          <div className="text-[7px] font-bold text-slate-400">
                            SLOT {sIdx + 1} {activeWeaponIdx === sIdx ? '• HAND' : ''}
                          </div>
                          <div className="max-w-[96px] truncate font-['Chakra_Petch'] text-[9px] font-bold">
                            {sw.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="relative flex items-center">
                      <Search className="pointer-events-none absolute left-2 h-3 w-3 text-slate-400" />
                      <input
                        type="text"
                        value={weaponQuery}
                        onChange={(e) => setWeaponQuery(e.target.value)}
                        placeholder={`Search ${ARSENAL_WEAPONS.length} weapons...`}
                        className="w-36 rounded border border-slate-700 bg-[#0d1526] py-1 pl-6 pr-2 text-[9px] text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {WEAPON_SKINS.map((sk) => (
                        <button
                          key={sk.id}
                          type="button"
                          onClick={() => onSelectSkin(sk.id)}
                          title={`Finish: ${sk.name}`}
                          className={`h-5 w-5 rounded border-2 ${
                            selectedSkin === sk.id ? 'border-white' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: `#${sk.accent.toString(16).padStart(6, '0')}` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                  {WEAPON_CATS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setWeaponCat(cat)}
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[8px] font-bold tracking-wider ${
                        weaponCat === cat
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-800 bg-[#0d1527] text-slate-400'
                      }`}
                    >
                      {cat === 'ALL' ? `ALL (${ARSENAL_WEAPONS.length})` : cat}
                    </button>
                  ))}
                </div>

                <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredWeapons.map((w) => {
                    const equippedInSlot = wardrobe.weaponSlots.indexOf(w.id);
                    const accentHex = `#${w.accentColor.toString(16).padStart(6, '0')}`;
                    const dmgPct = Math.min(100, Math.round((w.damage / 140) * 100));
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => equipWeaponToSlot(w.id)}
                        className={`w-36 shrink-0 snap-start overflow-hidden rounded-md border text-left transition sm:w-auto ${
                          equippedInSlot === equipSlot
                            ? 'border-amber-400 bg-amber-500/18'
                            : equippedInSlot !== -1
                              ? 'border-cyan-500/60 bg-cyan-500/10'
                              : 'border-slate-800 bg-[#0d1527] hover:border-slate-600'
                        }`}
                      >
                        <div
                          className="flex h-8 items-center justify-between px-2"
                          style={{ background: `linear-gradient(120deg, ${accentHex}33 0%, #091021 90%)` }}
                        >
                          <span className="font-mono text-[7.5px] font-extrabold" style={{ color: accentHex }}>
                            {w.category} • {w.rarity}
                          </span>
                          {equippedInSlot !== -1 && (
                            <span className="rounded bg-amber-400 px-1 font-mono text-[7px] font-black text-slate-950">
                              S{equippedInSlot + 1}
                            </span>
                          )}
                        </div>
                        <div className="p-1.5">
                          <div className="truncate font-['Chakra_Petch'] text-[10px] font-extrabold text-slate-100">
                            {w.name}
                          </div>
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                            <div className="h-full rounded-full" style={{ width: `${dmgPct}%`, backgroundColor: accentHex }} />
                          </div>
                          <div className="mt-1 flex items-center justify-between font-mono text-[8px] text-slate-400 tabular-nums">
                            <span className="text-amber-300">DMG {w.damage}</span>
                            <span>{w.melee ? 'MELEE ∞' : `MAG ${w.magSize}`}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== 4. PRESET GALLERY (6 PRO LOADOUTS + 3 CUSTOM SLOTS) ==================== */}
            {openDock === 'preset' && (
              <div className="flex flex-col gap-2.5">
                {/* 3 Custom Player Preset Slots */}
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {[0, 1, 2].map((idx) => {
                    const saved = customPresets[idx];
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-md border border-cyan-500/35 bg-[#0c162b] px-2.5 py-1.5"
                      >
                        <div className="min-w-0">
                          <div className="font-['Chakra_Petch'] text-[10px] font-extrabold text-cyan-300">
                            CUSTOM PRESET #{idx + 1}
                          </div>
                          <div className="truncate text-[8.5px] text-slate-300">
                            {saved
                              ? `${getHeroConfig(saved.hero).name} • ${getWeaponById(saved.weaponSlots[0]).name}`
                              : 'Empty — Save your current Hero, Gun & Vehicle'}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {saved && (
                            <button
                              type="button"
                              onClick={() => applyPresetLoadout(saved)}
                              className="rounded bg-amber-400 px-2 py-1 font-['Chakra_Petch'] text-[8.5px] font-black text-slate-950 active:scale-95"
                            >
                              EQUIP
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => saveCustomPresetSlot(idx)}
                            className="rounded border border-cyan-400/60 bg-cyan-500/20 px-2 py-1 font-['Chakra_Petch'] text-[8.5px] font-bold text-cyan-200 active:scale-95"
                          >
                            SAVE
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 6 Curated Pro Gallery Presets */}
                <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3">
                  {CURATED_PRESETS.map((p) => {
                    const isApplied = appliedPresetId === p.id;
                    const pHero = getHeroConfig(p.hero);
                    const pVeh = getVehicleConfig(p.vehicle);
                    const w1 = getWeaponById(p.weaponSlots[0]);
                    const w2 = getWeaponById(p.weaponSlots[1]);
                    return (
                      <div
                        key={p.id}
                        className={`flex w-56 shrink-0 snap-start flex-col justify-between overflow-hidden rounded-md border transition sm:w-auto ${
                          isApplied
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-800 bg-[#0d1527] hover:border-slate-600'
                        }`}
                      >
                        <div
                          className="flex items-center justify-between px-2.5 py-1.5"
                          style={{ background: `linear-gradient(120deg, ${p.accent}3a 0%, #091021 90%)` }}
                        >
                          <div>
                            <div className="font-mono text-[8px] font-extrabold tracking-widest" style={{ color: p.accent }}>
                              {p.role} PRESET
                            </div>
                            <div className="font-['Chakra_Petch'] text-xs font-extrabold text-white">{p.name}</div>
                          </div>
                          <Layers className="h-4 w-4" style={{ color: p.accent }} />
                        </div>

                        <div className="flex flex-col gap-1 p-2 text-[9px] text-slate-300">
                          <div className="flex justify-between">
                            <span className="text-slate-400">HERO:</span>
                            <span className="truncate font-bold text-white">{pHero.name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">GUNS:</span>
                            <span className="truncate font-bold text-amber-300">
                              {w1.name} + {w2.name}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">GARAGE:</span>
                            <span className="truncate font-bold text-cyan-300">{pVeh.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => applyPresetLoadout(p)}
                            className={`mt-1 w-full rounded py-1.5 font-['Chakra_Petch'] text-[9.5px] font-black tracking-wider transition active:scale-95 ${
                              isApplied
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                            }`}
                          >
                            {isApplied ? 'PRESET EQUIPPED ✓' : 'APPLY FULL PRESET'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== 5. VAULT GALLERY (CLOTHES, HELMETS, ARMOR, BAGS, GLOO, EMOTES) ==================== */}
            {openDock === 'vault' && (
              <div className="flex flex-col gap-2">
                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                  {(
                    [
                      { id: 'outfits', label: `CLOTHES (${OUTFITS.length})` },
                      { id: 'helmets', label: `HELMETS (${HELMETS.length})` },
                      { id: 'armors', label: `ARMOR (${ARMORS.length})` },
                      { id: 'bags', label: `BAGS (${BAGS.length})` },
                      { id: 'gloo', label: `GLOO (${GLOO_WALL_SKINS.length})` },
                      { id: 'emotes', label: `EMOTES (${EMOTES.length})` },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setVaultTab(t.id)}
                      className={`shrink-0 rounded border px-2 py-0.5 text-[9px] font-bold tracking-wider ${
                        vaultTab === t.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-800 bg-[#0d1527] text-slate-400'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {vaultTab === 'outfits' && (
                  <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                    {OUTFITS.map((o) => {
                      const torsoHex = `#${(o.torsoColor || 0x334155).toString(16).padStart(6, '0')}`;
                      const trimHex = `#${(o.trimColor || 0xf59e0b).toString(16).padStart(6, '0')}`;
                      const active = wardrobe.outfitId === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => onUpdateWardrobe({ ...wardrobe, outfitId: o.id })}
                          className={`w-32 shrink-0 snap-start overflow-hidden rounded-md border text-left sm:w-auto ${
                            active ? 'border-amber-400 bg-amber-500/20' : 'border-slate-800 bg-[#0d1527] hover:border-slate-600'
                          }`}
                        >
                          <div
                            className="flex h-10 items-end justify-between p-1.5"
                            style={{ background: `linear-gradient(135deg, ${torsoHex} 0%, ${trimHex} 100%)` }}
                          >
                            <span className="rounded bg-black/70 px-1 font-mono text-[7px] font-bold text-white">
                              {o.rarity}
                            </span>
                            {active && <Check className="h-3.5 w-3.5 rounded-full bg-amber-400 p-0.5 text-slate-950" />}
                          </div>
                          <div className="p-1.5">
                            <div className="truncate font-['Chakra_Petch'] text-[10px] font-bold text-slate-100">{o.name}</div>
                            <div className="text-[8px] text-slate-400">{o.tag}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {vaultTab === 'helmets' && (
                  <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-4">
                    {HELMETS.map((h) => {
                      const active = wardrobe.helmetId === h.id;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => onUpdateWardrobe({ ...wardrobe, helmetId: h.id })}
                          className={`w-36 shrink-0 snap-start rounded-md border p-2 text-left sm:w-auto ${
                            active ? 'border-amber-400 bg-amber-500/20' : 'border-slate-800 bg-[#0d1527]'
                          }`}
                        >
                          <div className="flex justify-between font-mono text-[8px] font-bold text-cyan-300">
                            <span>LV.{h.level} • {h.rarity}</span>
                            <span>-{Math.round(h.headshotReduction * 100)}% HS</span>
                          </div>
                          <div className="mt-1 truncate font-['Chakra_Petch'] text-[10.5px] font-bold text-slate-100">{h.name}</div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {vaultTab === 'armors' && (
                  <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-4">
                    {ARMORS.map((a) => {
                      const active = wardrobe.armorId === a.id;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => onUpdateWardrobe({ ...wardrobe, armorId: a.id })}
                          className={`w-36 shrink-0 snap-start rounded-md border p-2 text-left sm:w-auto ${
                            active ? 'border-amber-400 bg-amber-500/20' : 'border-slate-800 bg-[#0d1527]'
                          }`}
                        >
                          <div className="flex justify-between font-mono text-[8px] font-bold text-indigo-300">
                            <span>LV.{a.level} • {a.rarity}</span>
                            <span>+{a.maxArmor} SHD</span>
                          </div>
                          <div className="mt-1 truncate font-['Chakra_Petch'] text-[10.5px] font-bold text-slate-100">{a.name}</div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {vaultTab === 'bags' && (
                  <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-4">
                    {BAGS.map((b) => {
                      const active = wardrobe.bagId === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onUpdateWardrobe({ ...wardrobe, bagId: b.id })}
                          className={`w-36 shrink-0 snap-start rounded-md border p-2 text-left sm:w-auto ${
                            active ? 'border-amber-400 bg-amber-500/20' : 'border-slate-800 bg-[#0d1527]'
                          }`}
                        >
                          <div className="flex justify-between font-mono text-[8px] font-bold text-amber-300">
                            <span>LV.{b.level} • {b.rarity}</span>
                            <span>+{b.capacityBonus} CAP</span>
                          </div>
                          <div className="mt-1 truncate font-['Chakra_Petch'] text-[10.5px] font-bold text-slate-100">{b.name}</div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {vaultTab === 'gloo' && (
                  <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-4">
                    {GLOO_WALL_SKINS.map((g) => {
                      const active = wardrobe.glooSkinId === g.id;
                      const hex = `#${g.emissiveColor.toString(16).padStart(6, '0')}`;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => onUpdateWardrobe({ ...wardrobe, glooSkinId: g.id })}
                          className={`w-36 shrink-0 snap-start overflow-hidden rounded-md border text-left sm:w-auto ${
                            active ? 'border-cyan-400 bg-cyan-500/20' : 'border-slate-800 bg-[#0d1527]'
                          }`}
                        >
                          <div className="h-6 w-full" style={{ background: `linear-gradient(90deg, ${hex} 0%, #091021 100%)` }} />
                          <div className="p-1.5">
                            <div className="truncate font-['Chakra_Petch'] text-[10px] font-bold text-slate-100">{g.name}</div>
                            <div className="font-mono text-[8px] text-cyan-300">HP {g.hp} • {g.rarity}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {vaultTab === 'emotes' && (
                  <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-5">
                    {EMOTES.map((em) => {
                      const equipped = wardrobe.equippedEmotes.includes(em.id);
                      return (
                        <button
                          key={em.id}
                          type="button"
                          onClick={() => {
                            onPreviewEmote(em.id);
                            if (!equipped) {
                              const next = [em.id, ...wardrobe.equippedEmotes].slice(0, 6);
                              onUpdateWardrobe({ ...wardrobe, equippedEmotes: next });
                            }
                          }}
                          className={`w-36 shrink-0 snap-start rounded-md border p-2 text-left sm:w-auto ${
                            equipped ? 'border-amber-400 bg-amber-500/20' : 'border-slate-800 bg-[#0d1527]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[8px] font-bold text-amber-300">
                            <span>{em.rarity}</span>
                            {equipped && <Sparkles className="h-2.5 w-2.5" />}
                          </div>
                          <div className="mt-0.5 truncate font-['Chakra_Petch'] text-[10px] font-bold text-slate-100">
                            {em.name}
                          </div>
                          <div className="truncate text-[8px] text-slate-400">{em.description}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==================== 6. GARAGE GALLERY (16 VEHICLES + 3D TURNTABLE) ==================== */}
            {openDock === 'garage' && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: 'ALL', label: `ALL (${VEHICLES.length})` },
                        { id: 'land', label: 'LAND' },
                        { id: 'air', label: 'AIR & JET' },
                        { id: 'magic_air', label: 'UFO & MAGIC FLY' },
                        { id: 'water', label: 'BOAT' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setGarageFilter(f.id)}
                        className={`rounded border px-2 py-0.5 text-[8.5px] font-bold ${
                          garageFilter === f.id
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-slate-800 bg-[#0d1527] text-slate-400'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-[9px] text-amber-300">SHOWCASE: {vehCfg.name}</span>
                </div>

                <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 lg:grid-cols-4">
                  {filteredVehicles.map((v) => {
                    const selected = selectedVehicle === v.id;
                    const spdPct = Math.min(100, Math.round((v.maxSpeed / 85) * 100));
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVehicle(v.id)}
                        className={`w-44 shrink-0 snap-start overflow-hidden rounded-md border text-left transition sm:w-auto ${
                          selected
                            ? 'border-amber-400 bg-amber-500/18 shadow-[0_0_14px_rgba(245,158,11,0.2)]'
                            : 'border-slate-800 bg-[#0d1527] hover:border-slate-600'
                        }`}
                      >
                        <div
                          className="flex h-8 items-center justify-between px-2"
                          style={{ background: `linear-gradient(120deg, ${v.color}38 0%, #091021 90%)` }}
                        >
                          <span className="font-mono text-[8px] font-extrabold" style={{ color: v.color }}>
                            {v.type}
                          </span>
                          {selected && (
                            <span className="rounded bg-amber-400 px-1 font-mono text-[7px] font-black text-slate-950">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="p-2">
                          <div className="truncate font-['Chakra_Petch'] text-[10.5px] font-extrabold text-slate-100">
                            {v.name}
                          </div>
                          <div className="mt-0.5 truncate text-[8px] text-slate-400">{v.special}</div>
                          <div className="mt-1.5 flex items-center gap-2 font-mono text-[8px] text-slate-300 tabular-nums">
                            <span>SPD {v.maxSpeed}</span>
                            <span className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                              <span className="block h-full rounded-full" style={{ width: `${spdPct}%`, backgroundColor: v.color }} />
                            </span>
                            <span className="text-cyan-300">ARM {v.armor}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CAREER STATS */}
            {openDock === 'stats' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">
                    Historical match breakdown and K/D metrics
                  </span>
                  <button
                    type="button"
                    onClick={onOpenStatsOverview}
                    className="flex items-center gap-1.5 whitespace-nowrap rounded-md border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-200 transition-colors hover:bg-amber-500/25"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Open Stats Overview
                  </button>
                </div>
                <PlayerStatsPanel
                  isSignedIn={isSignedIn}
                  signingIn={signingIn}
                  loading={statsLoading}
                  matches={matchHistory}
                  onSignIn={onSignIn}
                />
              </div>
            )}

            {/* ==================== 7. LAB GALLERY (BIOMES, HDR ATMOSPHERE & WORLD SEED FORGE) ==================== */}
            {openDock === 'world' && (
              <div className="flex flex-col gap-2.5">
                {/* Visual Biome Atmosphere Gallery Cards */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {BIOME_LIST.map((b) => {
                    const selected = worldConfig.biome === b;
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => onUpdateWorldConfig({ ...worldConfig, biome: b })}
                        className={`overflow-hidden rounded-md border text-left transition ${
                          selected ? 'border-cyan-400 ring-1 ring-cyan-400/60' : 'border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div
                          className="flex h-12 items-end justify-between p-1.5"
                          style={{ background: BIOME_GRADIENTS[b] }}
                        >
                          <span className="rounded bg-black/65 px-1.5 py-0.5 font-mono text-[7.5px] font-bold text-white">
                            HDR BIOME
                          </span>
                          {selected && <Check className="h-3.5 w-3.5 rounded-full bg-cyan-400 p-0.5 text-slate-950" />}
                        </div>
                        <div className="bg-[#0d1527] px-2 py-1.5">
                          <div className="truncate font-['Chakra_Petch'] text-[10px] font-extrabold text-slate-100">
                            {BIOMES[b].name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* World Seed Forge & Terrain Controls */}
                <div className="grid gap-2 rounded-md border border-slate-800 bg-[#0b1325] p-2 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="mb-1 block text-[9px] font-bold tracking-wider text-amber-300">
                      WORLD SEED FORGE
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={worldConfig.seed}
                        onChange={(e) => onUpdateWorldConfig({ ...worldConfig, seed: e.target.value.toUpperCase() })}
                        className="flex-1 rounded border border-slate-700 bg-[#0d1526] px-2 py-1 font-mono text-[10px] text-slate-100 focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={randomizeSeed}
                        title="Randomize seed"
                        className="rounded border border-slate-700 bg-slate-800 px-2 text-amber-300"
                      >
                        <Dices className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:col-span-4">
                    <label className="text-[9px] font-bold text-slate-300">
                      ROUGH ({worldConfig.roughness.toFixed(1)})
                      <input
                        type="range"
                        min={0.5}
                        max={2.0}
                        step={0.1}
                        value={worldConfig.roughness}
                        onChange={(e) =>
                          onUpdateWorldConfig({ ...worldConfig, roughness: parseFloat(e.target.value) })
                        }
                        className="mt-1 w-full accent-amber-400"
                      />
                    </label>
                    <label className="text-[9px] font-bold text-slate-300">
                      DENSITY ({worldConfig.structureDensity.toFixed(1)})
                      <input
                        type="range"
                        min={0.5}
                        max={1.8}
                        step={0.1}
                        value={worldConfig.structureDensity}
                        onChange={(e) =>
                          onUpdateWorldConfig({ ...worldConfig, structureDensity: parseFloat(e.target.value) })
                        }
                        className="mt-1 w-full accent-cyan-400"
                      />
                    </label>
                  </div>

                  <div className="flex items-end gap-1.5 sm:col-span-3">
                    <button
                      type="button"
                      onClick={() => onUpdateWorldConfig({ ...worldConfig })}
                      className="flex flex-1 items-center justify-center gap-1 rounded border border-slate-700 bg-slate-800 py-1.5 text-[9px] font-bold text-slate-200"
                    >
                      <RefreshCw className="h-3 w-3" />
                      APPLY
                    </button>
                    <button
                      type="button"
                      disabled={savingWorld}
                      onClick={async () => {
                        setSavingWorld(true);
                        try {
                          await onSaveWorld();
                        } finally {
                          setSavingWorld(false);
                        }
                      }}
                      className="flex flex-1 items-center justify-center gap-1 rounded border border-cyan-500/45 bg-cyan-950/50 py-1.5 text-[9px] font-bold text-cyan-200 disabled:opacity-50"
                    >
                      <Save className="h-3 w-3" />
                      {savingWorld ? '...' : 'SAVE'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
