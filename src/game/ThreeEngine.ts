import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import {
  BIOMES,
  HALF_WORLD,
  VEHICLES,
  WORLD_SIZE,
  getHeroConfig,
  getVehicleConfig,
  type VehicleConfig,
} from './config.ts';
import {
  ARSENAL_WEAPONS,
  DEFAULT_WARDROBE,
  getArmorById,
  getBagById,
  getEmoteById,
  getGlooSkinById,
  getHelmetById,
  getWeaponById,
  type ArsenalWeaponDef,
  type PlayerWardrobe,
} from './catalog.ts';
import {
  buildLivingEcosystems,
  getNadiCenterX,
  isInsideNadiRiver,
  stepWildlife,
  type HarvestableCrop,
  type WildlifeEntity,
} from './wildlife.ts';
import type { MissionMetric } from './missions.ts';
import { audioFX, type KillstreakTier, type TerrainSurface } from './audio.ts';
import { haptics } from './haptics.ts';
import {
  applyEmotePose,
  createCharacterModel,
  createCyberWolfCompanion,
  createGlooWallMesh,
  createGroundLootMesh,
  createLiftPadMesh,
  createLootChestMesh,
  createParachuteCanopyMesh,
  createTransportPlaneMesh,
  createVehicleModel,
  equipCharacterWeapon,
  setCharacterWeaponStowed,
  type CharacterRigData,
  type GroundLootKind,
  type LootChestTier,
  type VehicleRigData,
} from './models.ts';
import {
  createRagdoll,
  stepRagdoll,
  type RagdollCause,
  type RagdollInstance,
} from './ragdoll.ts';
import type { AntiCheatTelemetrySample } from '../lib/antiCheat.ts';
import {
  createTerrainParams,
  isProceduralRoad,
  mulberry32,
  type ProceduralTerrainParams,
} from './proceduralNoise.ts';
import {
  buildUnifiedMegaWorld,
  GAME_MAPS,
  getMapDef,
  sampleMapTerrainHeight,
  type GameMapId,
} from './maps.ts';
import {
  DEFAULT_GAME_SETTINGS,
  type EngineTelemetry,
  type GameSettings,
  type VehicleCamMode,
} from './settings.ts';
import {
  findNearestRailSample,
  getRailwayTrack,
  sampleRailAtT,
} from './worldLandmarks.ts';
import { textureLib } from './textures.ts';
import type { BiomeId, HeroId, SkinId, VehicleId } from '../lib/firestoreStore.ts';

export type GameMode = 'BR' | 'BLITZ' | 'OPENWORLD';
export type GamePhase = 'lobby' | 'playing' | 'paused' | 'ended';
export type MatchStage = 'flyby' | 'staging' | 'skydive' | 'parachute' | 'combat';
export type BackpackConsumable = 'medkit' | 'bandage' | 'energy' | 'armor_kit' | 'gloo';
export type LobbyCameraMode = 'hero' | 'garage' | 'wide';
export type DynamicWeatherState = 'clear' | 'fog' | 'rain';
export type ScopeZoom = 1 | 2 | 4 | 8;
export type HitmarkerKind = 'none' | 'hit' | 'headshot' | 'vehicle_armor' | 'vehicle_chassis';

export interface TacticalMapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  activeMapId: GameMapId;
  sector: string;
  biome: BiomeId;
  mode: GameMode;
  zoneRadius: number;
  waypoint: { x: number; z: number } | null;
  vehicles: Array<{ x: number; z: number; name: string; mobility: string }>;
  crates: Array<{ x: number; z: number; falling: boolean }>;
  lootChests: Array<{ x: number; z: number; tier: LootChestTier }>;
  bots: Array<{ x: number; z: number }>;
  railPoints: Array<{ x: number; z: number }>;
}

export interface NearbyLootItem {
  id: number;
  kind: GroundLootKind;
  label: string;
  weaponId?: string;
  category?: string;
  rarity?: string;
  damage?: number;
  dist: number;
}

export interface WeaponSlotSnapshot {
  idx: 0 | 1 | 2;
  id: string;
  name: string;
  category: string;
  rarity: string;
  damage: number;
  magSize: number;
  ammo: number;
  reserve: number;
  melee: boolean;
}

export interface VehicleSeatSnapshot {
  index: number;
  role: 'DRIVER' | 'PASSENGER';
  occupant: string | null;
  isPlayer: boolean;
}
export type NarrativeEffectType =
  | 'weather_storm'
  | 'weather_clear'
  | 'supply_drop'
  | 'zone_stabilize'
  | 'morale_heal';

export interface WorldGenConfig {
  mapId: GameMapId;
  seed: string;
  biome: BiomeId;
  roughness: number;
  structureDensity: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  ep: number;
  maxEp: number;
  armorHp: number;
  maxArmorHp: number;
  helmetLevel: number;
  bagLevel: number;
  bagUsed: number;
  bagMax: number;
  kills: number;
  alive: number;
  mode: GameMode;
  matchStage: MatchStage;
  stageCountdown: number;
  flybyProgress: number;
  heroName: string;
  heroTag: string;
  heroPerk: string;
  mapName: string;
  mapSubtitle: string;
  dropAltitudeM: number;
  parachuteOpen: boolean;
  liftCooldown: number;
  liftMaxCooldown: number;
  nearLiftPad: boolean;
  sector: string;
  headingDeg: number;
  weaponIdx: number;
  weaponNames: [string, string, string];
  weaponSlots: WeaponSlotSnapshot[];
  activeWeaponName: string;
  activeWeaponCategory: string;
  isMeleeWeapon: boolean;
  ammo: number;
  reserve: number;
  reloading: boolean;
  ads: boolean;
  sniperScope: boolean;
  scopeZoom: ScopeZoom;
  stance: 'STAND' | 'CROUCH' | 'PRONE';
  medkits: number;
  bandages: number;
  energyDrinks: number;
  armorKits: number;
  glooWalls: number;
  inVehicle: boolean;
  vehicleName: string;
  vehicleSpecial: string;
  vehicleCamMode: VehicleCamMode;
  vehicleSeatIndex: number;
  vehicleSeats: VehicleSeatSnapshot[];
  vehicleOnRail: boolean;
  isFlyingVehicle: boolean;
  isWaterVehicle: boolean;
  altitudeM: number;
  speedKmh: number;
  interactPrompt: string;
  nearbyLootPrompt: string;
  nearbyLoot: NearbyLootItem[];
  terrainSurface: TerrainSurface;
  zoneRadius: number;
  zoneTimer: number;
  outsideZone: boolean;
  hitmarkerKind: HitmarkerKind;
  damageFlash: number;
  weatherMode: 'biome' | 'storm' | 'clear';
  weatherCycle: DynamicWeatherState;
  activeEmote: string | null;
  pointerLocked: boolean;
  fpsTarget: number;
  liveFps: number;
  waypointActive: boolean;
  waypointDistM: number;
  waypointBearingDeg: number;
  autoSprintLocked: boolean;
  supplyDropCooldown: number;
  supplyDropMaxCooldown: number;
}

export type MatchReplayEventKind =
  | 'drop'
  | 'kill'
  | 'headshot'
  | 'streak'
  | 'loot'
  | 'vehicle'
  | 'sector'
  | 'outcome';

export interface MatchReplayEvent {
  timeSec: number;
  kind: MatchReplayEventKind;
  title: string;
  detail: string;
  sector: string;
  x: number;
  z: number;
}

export interface KillcamFrame {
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
}

export interface DeathReplayPayload {
  worldSeed: string;
  mapId: GameMapId;
  biome: BiomeId;
  mode: GameMode;
  sector: string;
  cause: RagdollCause;
  isHeadshot: boolean;
  playerCallsign: string;
  playerHeroId: HeroId;
  playerWeaponName: string;
  attackerId: number | null;
  attackerName: string;
  attackerHeroId: HeroId;
  attackerWeaponName: string;
  durationSec: number;
  frames: KillcamFrame[];
}

export interface DeathReplayClip extends DeathReplayPayload {
  replayId: string;
  recordedAt: number;
}

export interface KillcamPlaybackProgress {
  active: boolean;
  paused: boolean;
  speed: number;
  currentTime: number;
  durationSec: number;
  attackerName: string;
  attackerWeaponName: string;
  isHeadshot: boolean;
  cause: RagdollCause;
  sector: string;
}

export interface MatchResult {
  victory: boolean;
  kills: number;
  damageDealt: number;
  xpEarned: number;
  goldEarned: number;
  durationSec: number;
  mode: GameMode;
  mapId: GameMapId;
  worldSeed: string;
  sector: string;
  events: MatchReplayEvent[];
  deathReplay?: DeathReplayPayload | null;
}

export interface DamagePopupEvent {
  id: number;
  amount: number;
  headshot: boolean;
  kind?: 'body' | 'headshot' | 'vehicle_armor' | 'vehicle_chassis';
  screenX: number;
  screenY: number;
}

export interface KillFeedEvent {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  headshot: boolean;
}

export interface KillstreakEvent {
  id: number;
  kills: number;
  label: string;
  tier: KillstreakTier;
  accentHex: string;
}

export interface ThreeEngineCallbacks {
  onHudSnapshot: (hud: HudSnapshot) => void;
  onSectorEnter: (sector: string, loreTag: string) => void;
  onCombatEvent: (eventType: string, sector: string, kills: number, hp: number, alive: number) => void;
  onMatchEnd: (result: MatchResult) => void;
  onToast: (message: string) => void;
  onDamagePopup: (popup: DamagePopupEvent) => void;
  onKillFeed: (entry: KillFeedEvent) => void;
  onKillstreak?: (event: KillstreakEvent) => void;
  onPauseToggle: () => void;
  onMissionProgress?: (metric: MissionMetric, delta: number) => void;
  onKillcamProgress?: (state: KillcamPlaybackProgress | null) => void;
}

interface BuildingCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
}

interface GlooWallEntity {
  mesh: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  life: number;
}

interface GroundLootEntity {
  id: number;
  kind: GroundLootKind;
  label: string;
  weaponId?: string;
  amount: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

interface SupplyCrate {
  mesh: THREE.Group;
  x: number;
  z: number;
  y: number;
  collected: boolean;
  falling: boolean;
  targetY: number;
  beacon: THREE.Mesh;
}

interface VehicleSeatSlot {
  occupant: 'player' | 'squad' | null;
  name: string | null;
  mesh?: THREE.Group;
  heroId?: HeroId;
}

interface LootChestEntity {
  id: number;
  tier: LootChestTier;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  opened: boolean;
  openAnim: number;
  weaponId: string;
  medkits: number;
  gloo: number;
  armor: number;
  ammo: number;
}

interface VehicleAiPatrol {
  mode: 'rail' | 'loop';
  cx: number;
  cz: number;
  radius: number;
  angle: number;
  speed: number;
  altitude: number;
}

interface VehicleEntity {
  id: VehicleId;
  cfg: VehicleConfig;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  altitude: number;
  yaw: number;
  speed: number;
  steer: number;
  driftSlip: number;
  specialPhase: number;
  specialActive: boolean;
  maxSeats: number;
  seats: VehicleSeatSlot[];
  onRail: boolean;
  railT: number;
  railDir: 1 | -1;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  destroyed: boolean;
  aiPatrol?: VehicleAiPatrol;
}

interface LiftPadEntity {
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
}

interface BotMeshSlot {
  mesh: THREE.Group;
  telegraphRing: THREE.Mesh;
  parachuteMesh: THREE.Group;
  heroId: HeroId;
  assignedBotId: number | null;
}

interface BotEntity {
  id: number;
  name: string;
  heroId: HeroId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  weaponDef: ArsenalWeaponDef;
  fireCooldown: number;
  windupTimer: number;
  patrolX: number;
  patrolZ: number;
  strafeSign: number;
  animTime: number;
  crouching: boolean;
  medkits: number;
  healTimer: number;
  glooCooldown: number;
  tacticalState: 'roam' | 'engage' | 'cover' | 'heal' | 'rotate';
  botCombatTimer: number;
  airborne?: boolean;
  parachuteOpen?: boolean;
  dropTargetY?: number;
}

interface TracerEffect {
  line: THREE.Line;
  posAttr: THREE.BufferAttribute;
  mat: THREE.LineBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
}

interface ImpactParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

// Pre-allocated scratch objects to guarantee zero GC allocations inside the render loop
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _color = new THREE.Color();
const _screenProj = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndcCenter = new THREE.Vector2(0, 0);

const BOT_CALLSIGNS = [
  'BASTAR_VIPER',
  'KOTA_STRIKER',
  'RAIPUR_GHOST',
  'INDRAVATI_ACE',
  'DANTEWADA_OP',
  'BILASPUR_FOX',
  'KORBA_TITAN',
  'DURG_NOMAD',
  'CHITRAKOTE_X',
  'MAHANADI_ZERO',
  'SATPURA_WOLF',
  'DECCAN_HAWK',
  'IRON_RANGER',
  'SAND_SPECTER',
  'MONSOON_REAPER',
  'AMAZON_FANG',
  'JAGDALPUR_99',
  'BHILAI_STEEL',
  'RAIGARH_KING',
  'AMBIKAPUR_PRO',
  'SARGUJA_ACE',
  'KANKER_BLADE',
  'KAWARDHA_REX',
  'DHAMTARI_OP',
  'NADI_HUNTER',
];

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Mesa|Microsoft Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

// Subtle HDR cinematic color-grade, adaptive micro-sharpening & filmic vignette shader (runs pre-OutputPass in linear HDR space)
const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uContrast: { value: 1.06 },
    uSaturation: { value: 1.05 },
    uVignette: { value: 0.19 },
    uSharpen: { value: 0.24 },
    uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    uniform float uSharpen;
    uniform vec2 uTexelSize;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = max(texel.rgb, vec3(0.0));

      // Lightweight 4-tap adaptive contrast micro-sharpening for crisp PBR textures & distant silhouettes
      if (uSharpen > 0.001) {
        vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, uTexelSize.y)).rgb;
        vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, uTexelSize.y)).rgb;
        vec3 e = texture2D(tDiffuse, vUv + vec2(uTexelSize.x, 0.0)).rgb;
        vec3 w = texture2D(tDiffuse, vUv - vec2(uTexelSize.x, 0.0)).rgb;
        vec3 blur = (n + s + e + w) * 0.25;
        vec3 detail = clamp(col - blur, vec3(-0.18), vec3(0.18));
        col = max(col + detail * uSharpen, vec3(0.0));
      }

      // Filmic highlight roll-off to prevent white-light blowout on bright skies & metallic reflections
      col = col / (vec3(1.0) + col * 0.13);

      // Subtle cool-shadow / warm-highlight cinematic split-toning
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 coolShadow = vec3(0.955, 0.985, 1.045);
      vec3 warmHighlight = vec3(1.025, 1.002, 0.968);
      float hlMix = smoothstep(0.18, 0.85, lum);
      col *= mix(coolShadow, warmHighlight, hlMix);

      // Gentle contrast curve anchored around mid-grey 0.18
      col = max(vec3(0.0), (col - 0.18) * uContrast + 0.18);

      // Balanced saturation for photoreal depth without clipping
      float newLum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(newLum), col, uSaturation);

      // Subtle optical lens vignette
      vec2 centered = (vUv - 0.5) * vec2(1.18, 1.0);
      float vig = clamp(1.0 - dot(centered, centered) * uVignette * 1.32, 0.74, 1.0);
      col *= vig;

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

const RARITY_LOOT_COLORS: Record<string, number> = {
  COMMON: 0x94a3b8,
  RARE: 0x38bdf8,
  EPIC: 0xa855f7,
  LEGENDARY: 0xf59e0b,
  MYTHIC: 0xf43f5e,
};

export class ThreeEngine {
  private container: HTMLElement;
  private callbacks: ThreeEngineCallbacks;
  private isSoftwareGl: boolean;
  private isMobileDevice: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;

  // HDR Post-processing pipeline (hardware GPU only; bypassed on software WebGL)
  private hdrRT: THREE.WebGLRenderTarget | null = null;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private fxaaPass: ShaderPass | null = null;

  // Adaptive Dynamic Resolution Scaling & tab visibility throttling for silky-smooth FPS
  private basePixelRatio = 1;
  private drsScale = 1;
  private emaFrameMs = 16.6;
  private lastDrsAdjustTs = 0;
  private isTabHidden = false;

  // Lighting
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private muzzleLight: THREE.PointLight;

  // Stage groups
  private lobbyGroup: THREE.Group;
  private worldGroup: THREE.Group;
  private fxGroup: THREE.Group;

  // Lobby showcase entities
  private lobbyHeroMesh: THREE.Group | null = null;
  private lobbyWolfMesh: THREE.Group | null = null;
  private lobbyVehicleMesh: THREE.Group | null = null;
  private lobbyPortalVortex: THREE.Mesh | null = null;
  private lobbyPortalHalo: THREE.Mesh | null = null;
  private lobbySkyDome: THREE.Mesh | null = null;
  private worldSkyDome: THREE.Mesh | null = null;
  private lobbyPollen: THREE.Points | null = null;
  private lobbyCamMode: LobbyCameraMode = 'hero';
  private lobbyHeroYaw = 0.08;
  private lobbyDragActive = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private aimTouchId: number | null = null;

  // Procedural world state
  private worldConfig: WorldGenConfig = {
    mapId: 'clock_tower',
    seed: 'CLOCK-74',
    biome: 'canyon_gold',
    roughness: 1.0,
    structureDensity: 1.0,
  };
  private terrainParams: ProceduralTerrainParams;
  private terrainMesh: THREE.Mesh | null = null;
  private oceanMesh: THREE.Mesh | null = null;
  private zoneRingMesh: THREE.Mesh | null = null;
  private buildings: BuildingCollider[] = [];
  private vehicles: VehicleEntity[] = [];
  private bots: BotEntity[] = [];
  private botMeshPool: BotMeshSlot[] = [];
  private crates: SupplyCrate[] = [];
  private lootChests: LootChestEntity[] = [];
  private glooWallsList: GlooWallEntity[] = [];
  private groundLoot: GroundLootEntity[] = [];
  private liftPads: LiftPadEntity[] = [];
  private transportPlaneMesh: THREE.Group | null = null;
  private planeProgress = 0;
  private planeOriginX = 0;
  private planeOriginZ = 0;
  private planeDirX = 1;
  private planeDirZ = 0;
  private playerParachuteMesh: THREE.Group | null = null;
  private wildlife: WildlifeEntity[] = [];
  private crops: HarvestableCrop[] = [];
  private rainLines: THREE.LineSegments | null = null;
  private rainPositions: Float32Array | null = null;
  private tracers: TracerEffect[] = [];
  private particles: ImpactParticle[] = [];
  private particleGeo!: THREE.BoxGeometry;
  private tracerCursor = 0;
  private particleCursor = 0;
  private matchEvents: MatchReplayEvent[] = [];
  private sectorCheckAccum = 0;
  private ragdolls: RagdollInstance[] = [];
  private vehicleCollisionCooldown = 0;
  private playerEliminated = false;
  private playerDeathTimer = 0;
  private mobileHandbrake = false;
  private handbrakePulseTimer = 0;
  private driftSmokeAccum = 0;
  private minimapBackdropCanvas: HTMLCanvasElement | null = null;
  private minimapBackdropKey = '';
  private mapWaypoint: { x: number; z: number } | null = null;
  private waypointBeaconMesh: THREE.Group | null = null;
  private autoSprintLocked = false;
  private supplyDropCooldown = 0;
  private readonly supplyDropMaxCooldown = 45;

  // 10-second Death Replay Ring Buffer (10 Hz, 100 pre-allocated frames — zero GC stutter)
  private readonly killcamBufferSize = 100;
  private killcamRing: KillcamFrame[] = Array.from({ length: 100 }, () => ({
    t: 0,
    px: 0,
    py: 0,
    pz: 0,
    pyaw: 0,
    ppitch: 0,
    pHp: 100,
    pCrouch: false,
    pInVehicle: false,
    ax: 0,
    ay: 0,
    az: 0,
    ayaw: 0,
    aHp: 100,
    aCrouch: false,
    fired: false,
    hitPlayer: false,
  }));
  private killcamCursor = 0;
  private killcamCount = 0;
  private killcamSampleAccum = 0;
  private killcamFiredFlag = false;
  private killcamHitFlag = false;
  private lastAttacker: {
    id: number | null;
    name: string;
    heroId: HeroId;
    weaponName: string;
    cause: RagdollCause;
    isHeadshot: boolean;
  } | null = null;
  private frozenDeathReplay: DeathReplayPayload | null = null;

  // 3D Attacker-POV Killcam playback state
  private killcamActive = false;
  private killcamClip: DeathReplayClip | null = null;
  private killcamTime = 0;
  private killcamSpeed = 1;
  private killcamPaused = false;
  private killcamActorGroup: THREE.Group | null = null;
  private killcamAttackerMesh: THREE.Group | null = null;
  private killcamVictimMesh: THREE.Group | null = null;
  private killcamLastStepIdx = -1;
  private killcamProgressEmitAccum = 0;

  // Loadout, wardrobe & mode
  private selectedHero: HeroId = 'cyber_frost';
  private selectedVehicle: VehicleId = 'harvester';
  private selectedSkin: SkinId = 'dragon_gold';
  private wardrobe: PlayerWardrobe = { ...DEFAULT_WARDROBE };
  private activeWeapons: [ArsenalWeaponDef, ArsenalWeaponDef, ArsenalWeaponDef] = [
    getWeaponById(DEFAULT_WARDROBE.weaponSlots[0]),
    getWeaponById(DEFAULT_WARDROBE.weaponSlots[1]),
    getWeaponById(DEFAULT_WARDROBE.weaponSlots[2]),
  ];
  private gameMode: GameMode = 'BR';
  private phase: GamePhase = 'lobby';
  private matchStage: MatchStage = 'combat';
  private stageCountdown = 0;
  private flybyElapsed = 0;
  private readonly flybyDuration = 5.0;
  private weatherOverride: 'biome' | 'storm' | 'clear' = 'biome';
  private weatherCycleState: DynamicWeatherState = 'clear';
  private weatherCycleTimer = 46;
  private weatherMissionAccum = 0;
  private vehicleDistanceAccum = 0;
  private meleeSwingTimer = 0;

  // Player runtime state
  private playerMesh: THREE.Group | null = null;
  private playerX = 0;
  private playerY = 2.3;
  private playerZ = 0;
  private playerVy = 0;
  private playerYaw = 0;
  private playerPitch = 0.14;
  private onGround = true;
  private hp = 100;
  private maxHp = 100;
  private ep = 40;
  private maxEp = 100;
  private epRegenAccum = 0;
  private armorHp = 75;
  private maxArmorHp = 75;
  private kills = 0;
  private matchDamageDealt = 0;
  private killstreakSeq = 1;
  private medkits = 3;
  private bandages = 4;
  private energyDrinks = 2;
  private armorKits = 2;
  private glooWallsCount = 4;
  private liftCooldown = 0;
  private liftMaxCooldown = 3.5;
  private nearLiftPad = false;
  private stance: 'STAND' | 'CROUCH' | 'PRONE' = 'STAND';
  private weaponIdx = 0;
  private weaponAmmo: number[] = [30, 5, 99];
  private weaponReserve: number[] = [210, 40, 999];
  private fireCooldown = 0;
  private reloadTimer = 0;
  private muzzleFlashTimer = 0;
  private recoilOffset = 0;
  private cameraShake = 0;
  private hitstopTimer = 0;
  private hitmarkerTimer = 0;
  private hitmarkerKind: HitmarkerKind = 'none';
  private damageFlash = 0;
  private activeVehicle: VehicleEntity | null = null;
  private playerSeatIndex = 0;
  private scopeZoom: ScopeZoom = 1;
  private vehicleCamMode: VehicleCamMode = 'chase';
  private vehicleCamYawOffset = 0;
  private vehicleCamPitch = 0.16;
  private vehicleCamManualTimer = 0;
  private currentSector = 'CANYON LANDING';
  private matchStartTime = 0;
  private playerAnimTime = 0;
  private lastFootstepHalfCycle = -1;
  private currentTerrainSurface: TerrainSurface = 'grass';
  private nearbyLootPrompt = '';
  private regenAccum = 0;
  private zoneRadius = 235;
  private zoneTargetRadius = 32;
  private zoneTimer = 180;
  private zonePausedTimer = 0;
  private outsideZoneDmgAccum = 0;
  private activeEmoteId: string | null = null;
  private activeEmoteElapsed = 0;
  private activeEmoteDuration = 0;
  private lobbyEmoteId: string | null = null;
  private lobbyEmoteElapsed = 0;
  private lobbyEmoteDuration = 0;
  private lootSeq = 1;
  private chestSeq = 1;

  // Input state
  private keys = new Set<string>();
  private mouseFireDown = false;
  private mouseAdsDown = false;
  private pointerLocked = false;
  private pointerLockUnsupported = false;
  private gameDragLook = false;
  private mobileMoveX = 0;
  private mobileMoveY = 0;
  private mobileFire = false;
  private mobileAds = false;
  private mobileAscend = false;
  private mobileDescend = false;

  // Minimap external canvas
  private minimapCanvas: HTMLCanvasElement | null = null;

  // Game settings & live developer telemetry
  private settings: GameSettings = { ...DEFAULT_GAME_SETTINGS };
  private fpsFrames = 0;
  private fpsAccum = 0;
  private lastRenderTs = 0;
  private contextLost = false;
  private telemetry: EngineTelemetry = {
    fps: 60,
    frameTimeMs: 16.7,
    drawCalls: 0,
    triangles: 0,
  };

  // Loop & lifecycle
  private disposed = false;
  private rafId = 0;
  private softTimerId = 0;
  private lastFrameTs = 0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;
  private popupSeq = 1;
  private killFeedSeq = 1;
  private resizeObserver: ResizeObserver;

  // Bound event handlers for deterministic cleanup
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundContextMenu: (e: MouseEvent) => void;
  private boundPointerLockChange: () => void;
  private boundPointerLockError: () => void;
  private boundTouchStart: (e: TouchEvent) => void;
  private boundTouchMove: (e: TouchEvent) => void;
  private boundTouchEnd: (e: TouchEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;
  private boundVisibilityChange: () => void;

  constructor(
    container: HTMLElement,
    initialWorld: WorldGenConfig,
    initialLoadout: {
      hero: HeroId;
      vehicle: VehicleId;
      skin: SkinId;
      mode: GameMode;
      wardrobe?: PlayerWardrobe;
    },
    callbacks: ThreeEngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.worldConfig = { ...initialWorld };
    this.selectedHero = initialLoadout.hero;
    this.selectedVehicle = initialLoadout.vehicle;
    this.selectedSkin = initialLoadout.skin;
    this.gameMode = initialLoadout.mode;
    if (initialLoadout.wardrobe) {
      this.wardrobe = { ...initialLoadout.wardrobe };
      this.syncActiveWeaponsFromWardrobe();
    }
    this.terrainParams = createTerrainParams(
      this.worldConfig.seed,
      this.worldConfig.roughness,
      this.worldConfig.structureDensity
    );

    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobileDevice =
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
      (window.innerWidth <= 920 && 'ontouchstart' in window);

    const maxInitDpr = this.isSoftwareGl ? 1 : this.isMobileDevice ? 1.25 : 1.5;
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxInitDpr));
    this.renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const maxAniso = Math.min(this.isMobileDevice ? 4 : 8, this.renderer.capabilities.getMaxAnisotropy());
    textureLib.setMaxAnisotropy(this.isSoftwareGl ? 1 : maxAniso);

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161224);
    this.scene.fog = new THREE.FogExp2(0x261d3a, 0.0078);

    this.camera = new THREE.PerspectiveCamera(
      this.settings.fov,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.15,
      1850
    );
    this.camera.position.set(0.0, 1.56, 4.45);

    // PBR Environment reflections (balanced studio/outdoor IBL calibrated to avoid white glare)
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.5;

    // Realistic three-point + hemisphere cinema lighting rig calibrated for ACES Filmic HDR
    this.hemiLight = new THREE.HemisphereLight(0xcbd5f5, 0x26211e, 0.56);
    this.scene.add(this.hemiLight);

    const initShadowSize = this.isSoftwareGl || this.isMobileDevice ? 1024 : 2048;
    this.sunLight = new THREE.DirectionalLight(0xffe4c4, 1.35);
    this.sunLight.position.set(85, 130, 72);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(initShadowSize, initShadowSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 320;
    const d = 62;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.36);
    this.rimLight.position.set(-55, 48, -75);
    this.scene.add(this.rimLight);

    // Single reusable player muzzle PointLight (keeps NUM_POINT_LIGHTS tiny & constant — zero shader hangs!)
    this.muzzleLight = new THREE.PointLight(0xffb703, 0, 9);

    this.basePixelRatio = Math.min(window.devicePixelRatio || 1, maxInitDpr);

    // HDR Post-Processing Composer (HalfFloat HDR RT + selective HDR UnrealBloomPass + Filmic Grade + ACES OutputPass + FXAA)
    // Uses samples: 0 to avoid WebGL2 HalfFloat MSAA white-blit artifacts and mobile GPU stalls, paired with fast FXAA edge smoothing.
    if (!this.isSoftwareGl) {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      this.hdrRT = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        samples: 0,
      });
      this.composer = new EffectComposer(this.renderer, this.hdrRT);
      this.composer.setPixelRatio(this.basePixelRatio);
      this.composer.setSize(w, h);

      const renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(renderPass);

      // High HDR threshold (1.18) guarantees ONLY true emissives bloom — never sky, clouds, or sunlit terrain!
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
        Math.min(0.55, this.settings.bloomStrength),
        0.28,
        1.18
      );
      this.bloomPass.enabled = this.settings.hdrBloom;
      this.composer.addPass(this.bloomPass);

      this.gradePass = new ShaderPass(CinematicGradeShader);
      this.gradePass.enabled = this.settings.cinematicGrade;
      this.composer.addPass(this.gradePass);

      const outputPass = new OutputPass();
      this.composer.addPass(outputPass);

      this.fxaaPass = new ShaderPass(FXAAShader);
      this.fxaaPass.enabled = this.settings.graphicsQuality !== 'low';
      this.composer.addPass(this.fxaaPass);
      this.syncPostFxResolution(w, h, this.basePixelRatio);
    }

    this.lobbyGroup = new THREE.Group();
    this.worldGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.fxGroup.add(this.muzzleLight);
    this.worldGroup.visible = false;
    this.scene.add(this.lobbyGroup, this.worldGroup, this.fxGroup);

    this.initFxPools();
    this.buildLobbyStage();
    this.rebuildLobbyLoadout();
    this.applyAtmosphere();

    // Event bindings
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.handleWindowBlur.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundContextMenu = (e: MouseEvent) => {
      if (this.phase === 'playing') e.preventDefault();
    };
    this.boundPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    };
    this.boundPointerLockError = () => {
      this.pointerLockUnsupported = true;
      this.pointerLocked = false;
    };
    this.boundTouchStart = this.handleTouchStart.bind(this);
    this.boundTouchMove = this.handleTouchMove.bind(this);
    this.boundTouchEnd = this.handleTouchEnd.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.boundContextRestored = () => {
      this.contextLost = false;
      this.handleResize();
    };
    this.boundVisibilityChange = () => {
      this.isTabHidden = document.hidden;
      if (!this.isTabHidden) {
        const now = performance.now();
        this.lastFrameTs = now;
        this.lastRenderTs = now;
      }
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    dom.addEventListener('contextmenu', this.boundContextMenu);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    document.addEventListener('pointerlockerror', this.boundPointerLockError);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);
    dom.addEventListener('touchstart', this.boundTouchStart, { passive: true });
    dom.addEventListener('touchmove', this.boundTouchMove, { passive: true });
    window.addEventListener('touchend', this.boundTouchEnd);
    dom.addEventListener('webglcontextlost', this.boundContextLost);
    dom.addEventListener('webglcontextrestored', this.boundContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastFrameTs = performance.now();
    this.lastRenderTs = this.lastFrameTs;
    this.scheduleNextFrame();
  }

  private syncPostFxResolution(w: number, h: number, pixelRatio: number) {
    const rw = Math.max(1, w * pixelRatio);
    const rh = Math.max(1, h * pixelRatio);
    if (this.fxaaPass && this.fxaaPass.uniforms?.resolution) {
      this.fxaaPass.uniforms.resolution.value.set(1 / rw, 1 / rh);
    }
    if (this.gradePass && this.gradePass.uniforms?.uTexelSize) {
      this.gradePass.uniforms.uTexelSize.value.set(1 / rw, 1 / rh);
    }
  }

  // Snaps directional shadow frustum center to exact world-space texel increments to eliminate shadow-edge shimmering
  private updateSunShadowRig(focusX: number, focusY: number, focusZ: number) {
    const mapSize = Math.max(256, this.sunLight.shadow.mapSize.x || 1024);
    const frustumWidth = this.sunLight.shadow.camera.right - this.sunLight.shadow.camera.left;
    const texelWorld = frustumWidth / mapSize;
    const snapX = Math.round(focusX / texelWorld) * texelWorld;
    const snapZ = Math.round(focusZ / texelWorld) * texelWorld;
    const snapY = Math.round(focusY / (texelWorld * 2)) * (texelWorld * 2);
    this.sunLight.position.set(snapX + 85, snapY + 125, snapZ + 68);
    this.sunLight.target.position.set(snapX, snapY, snapZ);
    this.sunLight.target.updateMatrixWorld();
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    }
    this.syncPostFxResolution(w, h, this.renderer.getPixelRatio());
  }

  private afterDraw(fn: () => void) {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.WAIT_FAILED || status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
            gl.deleteSync(sync);
            this.softTimerId = window.setTimeout(fn, 80);
          } else {
            this.softTimerId = window.setTimeout(poll, 16);
          }
        };
        this.softTimerId = window.setTimeout(poll, 16);
        return;
      }
    }
    this.softTimerId = window.setTimeout(fn, 90);
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  // ==================== ZERO-ALLOCATION POOLED FX INITIALIZER ====================
  private initFxPools() {
    this.particleGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const tracerPoolSize = this.isSoftwareGl ? 16 : 32;
    for (let i = 0; i < tracerPoolSize; i++) {
      const arr = new Float32Array(6);
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(arr, 3);
      geo.setAttribute('position', posAttr);
      const mat = new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.frustumCulled = false;
      this.fxGroup.add(line);
      this.tracers.push({ line, posAttr, mat, active: false, life: 0, maxLife: 0.08 });
    }

    const particlePoolSize = this.isSoftwareGl ? 32 : 72;
    for (let i = 0; i < particlePoolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.fxGroup.add(mesh);
      this.particles.push({ mesh, mat, active: false, vx: 0, vy: 0, vz: 0, life: 0 });
    }
  }

  // ==================== PHOTOREALISTIC DUSK ESPORTS STADIUM & RIFT PORTAL LOBBY ====================
  private buildLobbyStage() {
    const stageFloorTex = textureLib.getLobbyStageFloorTex();

    // 1. Main Dark Brushed Concrete/Slate Tactical Stage Floor
    const stageFloorMat = new THREE.MeshStandardMaterial({
      map: stageFloorTex,
      bumpMap: stageFloorTex,
      bumpScale: 0.035,
      color: 0xcbd5e1,
      roughness: 0.48,
      metalness: 0.32,
    });
    const mainFloor = new THREE.Mesh(new THREE.PlaneGeometry(92, 92), stageFloorMat);
    mainFloor.rotation.x = -Math.PI / 2;
    mainFloor.position.y = 0;
    mainFloor.receiveShadow = true;
    this.lobbyGroup.add(mainFloor);

    // 2. Sculpted Tactical Arena Platform Deck + Angled Wing Ramps (matching reference geometry)
    const deckMat = new THREE.MeshStandardMaterial({
      map: stageFloorTex,
      color: 0x94a3b8,
      roughness: 0.38,
      metalness: 0.45,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1a2030,
      roughness: 0.42,
      metalness: 0.72,
    });
    const violetEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xc4b5fd,
      emissive: 0x9333ea,
      emissiveIntensity: 0.95,
      roughness: 0.24,
      metalness: 0.12,
    });
    const warmRimEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.72,
      roughness: 0.28,
      metalness: 0.2,
    });

    // Center raised trapezoidal stage slab
    const centerDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.9, 0.12, 8), deckMat);
    centerDeck.position.set(0.2, 0.02, -0.4);
    centerDeck.rotation.y = Math.PI / 8;
    centerDeck.receiveShadow = true;
    this.lobbyGroup.add(centerDeck);

    // Subtle crisp violet-lavender perimeter floor accent bars flanking hero
    const leftFloorBar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.04, 0.09), violetEdgeMat);
    leftFloorBar.position.set(-4.1, 0.04, 0.6);
    leftFloorBar.rotation.y = 0.22;
    const rightFloorBar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.04, 0.09), violetEdgeMat);
    rightFloorBar.position.set(4.5, 0.04, 0.5);
    rightFloorBar.rotation.y = -0.22;
    const backFloorBar = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.04, 0.1), violetEdgeMat);
    backFloorBar.position.set(0.2, 0.04, -3.55);
    this.lobbyGroup.add(leftFloorBar, rightFloorBar, backFloorBar);

    // Angled metallic Esports stage fins (left & right silhouette framing the hero)
    const finGeo = new THREE.BoxGeometry(3.4, 0.14, 1.35);
    const leftFin = new THREE.Mesh(finGeo, darkMetalMat);
    leftFin.position.set(-3.35, 0.55, -2.5);
    leftFin.rotation.set(0.08, 0.42, 0.36);
    leftFin.castShadow = true;
    leftFin.receiveShadow = true;

    const rightFin = new THREE.Mesh(finGeo, darkMetalMat);
    rightFin.position.set(4.25, 0.55, -2.6);
    rightFin.rotation.set(0.08, -0.42, -0.36);
    rightFin.castShadow = true;
    rightFin.receiveShadow = true;

    const leftFinEdge = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.04, 0.06), violetEdgeMat);
    leftFinEdge.position.set(-3.35, 0.62, -1.85);
    leftFinEdge.rotation.set(0.08, 0.42, 0.36);
    const rightFinEdge = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.04, 0.06), violetEdgeMat);
    rightFinEdge.position.set(4.25, 0.62, -1.95);
    rightFinEdge.rotation.set(0.08, -0.42, -0.36);
    this.lobbyGroup.add(leftFin, rightFin, leftFinEdge, rightFinEdge);

    // 3. Curved Dusk Esports Stadium Arena Backdrop (photorealistic open-air bowl)
    const stadiumGroup = new THREE.Group();
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x3b354a,
      roughness: 0.84,
      metalness: 0.12,
    });
    const steelRoofMat = new THREE.MeshStandardMaterial({
      color: 0x262336,
      roughness: 0.52,
      metalness: 0.62,
    });
    const bannerGlowWarm = new THREE.MeshBasicMaterial({ color: 0xfdba74 });
    const bannerGlowPink = new THREE.MeshBasicMaterial({ color: 0xf472b6 });

    const segCount = 14;
    const bowlRadius = 26;
    for (let i = 0; i < segCount; i++) {
      // Semicircle behind camera view (from left to right behind hero)
      const angle = Math.PI + ((i + 0.5) / segCount) * Math.PI;
      const sx = Math.cos(angle) * bowlRadius;
      const sz = Math.sin(angle) * bowlRadius - 2.0;

      const stand = new THREE.Group();
      stand.position.set(sx, 0, sz);
      stand.lookAt(0, 0, -2.0);

      // Lower & upper concrete seating tiers
      const lowerTier = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.2, 3.4), concreteMat);
      lowerTier.position.set(0, 1.6, 0);
      const upperTier = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 4.2), concreteMat);
      upperTier.position.set(0, 5.2, -1.6);

      // Illuminated LED stadium ribbon strip (realistic warm amber / sunset rose glow)
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(6.1, 0.34, 0.18),
        i % 3 === 0 ? bannerGlowPink : bannerGlowWarm
      );
      ribbon.position.set(0, 3.35, 1.72);

      // Cantilevered steel roof canopy
      const roof = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.42, 6.4), steelRoofMat);
      roof.position.set(0, 8.6, -1.2);
      roof.rotation.x = 0.14;

      stand.add(lowerTier, upperTier, ribbon, roof);

      // Stadium floodlight towers at key architectural ribs
      if (i === 2 || i === 5 || i === 8 || i === 11) {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 13.5, 0.65), steelRoofMat);
        pylon.position.set(0, 6.75, -3.2);
        const lightBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.48, 0.32), warmRimEdgeMat);
        lightBar.position.set(0, 13.1, -2.7);
        stand.add(pylon, lightBar);
      }

      stadiumGroup.add(stand);
    }
    this.lobbyGroup.add(stadiumGroup);

    // 4. Towering Glowing Violet-Blue Triangular Energy Rift Portal (Signature Backdrop)
    const portalGroup = new THREE.Group();
    portalGroup.position.set(0.88, 0.08, -3.35);

    const triW = 3.15;
    const triH = 6.35;
    const triShape = new THREE.Shape();
    triShape.moveTo(-triW, 0);
    triShape.lineTo(triW, 0);
    triShape.lineTo(0, triH);
    triShape.closePath();

    const triGeo = new THREE.ShapeGeometry(triShape, 1);
    // Normalize UVs to [0, 1] so the vortex texture centers cleanly inside the triangle
    const posAttr = triGeo.attributes.position;
    const uvArr = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      uvArr[i * 2] = (posAttr.getX(i) + triW) / (triW * 2);
      uvArr[i * 2 + 1] = posAttr.getY(i) / triH;
    }
    triGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

    const portalTex = textureLib.getPortalVortexTex();
    const portalCoreMat = new THREE.MeshBasicMaterial({
      map: portalTex,
      color: 0xc4b5fd,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const portalCore = new THREE.Mesh(triGeo, portalCoreMat);
    portalGroup.add(portalCore);
    this.lobbyPortalVortex = portalCore;

    // Backing dark-violet depth plate so the additive plasma reads richly against the dusk sky
    const portalBackMat = new THREE.MeshBasicMaterial({
      color: 0x2e1065,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const portalBack = new THREE.Mesh(triGeo, portalBackMat);
    portalBack.position.z = -0.06;
    portalGroup.add(portalBack);

    // Luminous lavender beveled triangular energy edge rails (calibrated to prevent white-light blowout)
    const edgeGlowMat = new THREE.MeshBasicMaterial({ color: 0xc4b5fd });
    const outerGlowMat = new THREE.MeshBasicMaterial({
      color: 0x9333ea,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sideLen = Math.hypot(triW, triH);
    const sideAngle = Math.atan2(triW, triH);

    const makeRail = (len: number, radius: number, mat: THREE.Material) =>
      new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);

    const leftRail = makeRail(sideLen, 0.055, edgeGlowMat);
    leftRail.position.set(-triW * 0.5, triH * 0.5, 0.02);
    leftRail.rotation.z = -sideAngle;
    const leftHalo = makeRail(sideLen + 0.1, 0.16, outerGlowMat);
    leftHalo.position.copy(leftRail.position);
    leftHalo.rotation.copy(leftRail.rotation);

    const rightRail = makeRail(sideLen, 0.055, edgeGlowMat);
    rightRail.position.set(triW * 0.5, triH * 0.5, 0.02);
    rightRail.rotation.z = sideAngle;
    const rightHalo = makeRail(sideLen + 0.1, 0.16, outerGlowMat);
    rightHalo.position.copy(rightRail.position);
    rightHalo.rotation.copy(rightRail.rotation);

    const baseRail = makeRail(triW * 2, 0.05, edgeGlowMat);
    baseRail.position.set(0, 0.03, 0.02);
    baseRail.rotation.z = Math.PI / 2;

    portalGroup.add(leftRail, leftHalo, rightRail, rightHalo, baseRail);

    // Overhead Violet Sky Vortex Halo swirling above the triangle apex
    const haloMat = new THREE.MeshBasicMaterial({
      map: portalTex,
      color: 0xc084fc,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const vortexHalo = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 5.4), haloMat);
    vortexHalo.position.set(0, triH + 0.35, -0.35);
    vortexHalo.rotation.x = 0.52;
    portalGroup.add(vortexHalo);
    this.lobbyPortalHalo = vortexHalo;

    // Cool Violet Portal Backlight + Warm Dusk Key Fill for Hero & Wolf (balanced for ACES Filmic)
    const portalLight = new THREE.PointLight(0x8b5cf6, 1.85, 13);
    portalLight.position.set(0.85, 2.6, -2.1);
    const heroKeyFill = new THREE.PointLight(0xffdfb8, 0.88, 10);
    heroKeyFill.position.set(-2.2, 2.9, 3.2);
    const floorBounce = new THREE.PointLight(0x9333ea, 0.62, 8);
    floorBounce.position.set(0.3, 0.55, 0.4);
    this.lobbyGroup.add(portalGroup, portalLight, heroKeyFill, floorBounce);

    // 5. Cyber-Frost Wolf Companion crouched alertly beside the hero on the right
    this.lobbyWolfMesh = createCyberWolfCompanion();
    this.lobbyWolfMesh.position.set(1.02, 0.08, 0.52);
    this.lobbyWolfMesh.rotation.y = 0.64;
    this.lobbyWolfMesh.scale.setScalar(0.95);
    this.lobbyGroup.add(this.lobbyWolfMesh);

    // 6. Subtle drifting ember & violet rift dust motes
    const rng = mulberry32(88421);
    const pollenCount = this.isSoftwareGl ? 36 : 72;
    const pArr = new Float32Array(pollenCount * 3);
    for (let i = 0; i < pollenCount; i++) {
      pArr[i * 3] = (rng() - 0.5) * 18;
      pArr[i * 3 + 1] = 0.35 + rng() * 6.5;
      pArr[i * 3 + 2] = -6 + rng() * 10;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xe9d5ff,
      size: 0.055,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.lobbyPollen = new THREE.Points(pGeo, pMat);
    this.lobbyGroup.add(this.lobbyPollen);

    // 7. Dual Sky Domes: Dusk Stadium Sky for Lobby & Realistic Daylight Sky for Gameplay World
    this.lobbySkyDome = new THREE.Mesh(
      new THREE.SphereGeometry(220, 32, 20),
      new THREE.MeshBasicMaterial({ map: textureLib.getStadiumSkyTex(), side: THREE.BackSide, fog: false })
    );
    this.lobbySkyDome.rotation.y = -Math.PI * 0.5;
    this.scene.add(this.lobbySkyDome);

    this.worldSkyDome = new THREE.Mesh(
      new THREE.SphereGeometry(1350, 32, 20),
      new THREE.MeshBasicMaterial({ map: textureLib.getSkyTex(), side: THREE.BackSide, fog: false })
    );
    this.worldSkyDome.visible = false;
    this.scene.add(this.worldSkyDome);
  }

  private syncActiveWeaponsFromWardrobe() {
    this.activeWeapons = [
      getWeaponById(this.wardrobe.weaponSlots[0]),
      getWeaponById(this.wardrobe.weaponSlots[1]),
      getWeaponById(this.wardrobe.weaponSlots[2]),
    ];
  }

  private rebuildLobbyLoadout() {
    if (this.lobbyHeroMesh) {
      this.lobbyGroup.remove(this.lobbyHeroMesh);
      disposeObject3D(this.lobbyHeroMesh);
    }
    this.lobbyHeroMesh = createCharacterModel(this.selectedHero, {
      weaponDef: this.activeWeapons[this.weaponIdx],
      weaponSkin: this.selectedSkin,
      wardrobe: this.wardrobe,
    });
    this.lobbyHeroMesh.position.set(0, 0.08, 0.22);
    this.lobbyHeroMesh.rotation.y = this.lobbyHeroYaw;
    this.lobbyGroup.add(this.lobbyHeroMesh);

    if (this.lobbyVehicleMesh) {
      this.lobbyGroup.remove(this.lobbyVehicleMesh);
      disposeObject3D(this.lobbyVehicleMesh);
    }
    this.lobbyVehicleMesh = createVehicleModel(this.selectedVehicle);
    this.lobbyVehicleMesh.position.set(10.2, 0.04, -4.6);
    this.lobbyVehicleMesh.rotation.y = -0.72;
    this.lobbyGroup.add(this.lobbyVehicleMesh);
  }

  // ==================== REAL-TIME PROCEDURAL ISLAND GENERATOR ====================
  private applyAtmosphere() {
    if (this.lobbySkyDome) this.lobbySkyDome.visible = this.phase === 'lobby';
    if (this.worldSkyDome) this.worldSkyDome.visible = this.phase !== 'lobby';

    const bgColor = this.scene.background instanceof THREE.Color ? this.scene.background : new THREE.Color();
    if (this.scene.background !== bgColor) this.scene.background = bgColor;
    const fogObj = this.scene.fog instanceof THREE.FogExp2 ? this.scene.fog : new THREE.FogExp2(0x261d3a, 0.0078);
    if (this.scene.fog !== fogObj) this.scene.fog = fogObj;

    if (this.phase === 'lobby') {
      bgColor.setHex(0x1b1430);
      fogObj.color.setHex(0x312042);
      fogObj.density = 0.0082;
      this.scene.environmentIntensity = 0.54;
      this.sunLight.color.setHex(0xffd6a5);
      this.sunLight.intensity = 1.24;
      this.sunLight.position.set(-28, 36, 26);
      this.sunLight.target.position.set(0, 1, 0);
      this.sunLight.target.updateMatrixWorld();
      this.hemiLight.color.setHex(0xc4b5fd);
      this.hemiLight.groundColor.setHex(0x261c30);
      this.hemiLight.intensity = 0.56;
      if (this.rainLines) this.rainLines.visible = false;
      return;
    }

    this.scene.environmentIntensity = 0.42;
    const preset = BIOMES[this.worldConfig.biome] || BIOMES.canyon_gold;
    let skyHex = preset.skyHex;
    let fogHex = preset.fogHex;
    let sunIntensity = preset.sunIntensity;
    let hemiIntensity = preset.hemiIntensity;
    let fogDensity = preset.fogDensity;

    const effWeather: DynamicWeatherState =
      this.weatherOverride === 'storm'
        ? 'rain'
        : this.weatherOverride === 'clear'
          ? 'clear'
          : this.weatherCycleState;

    if (effWeather === 'rain') {
      skyHex = 0x263447;
      fogHex = 0x334155;
      sunIntensity = 0.54;
      hemiIntensity = 0.46;
      fogDensity = 0.0065;
    } else if (effWeather === 'fog') {
      skyHex = 0x7e8fa3;
      fogHex = 0x99a9ba;
      sunIntensity = 0.72;
      hemiIntensity = 0.54;
      fogDensity = 0.0105;
    } else if (this.weatherOverride === 'clear') {
      skyHex = 0x62a8d4;
      fogHex = 0x93c0db;
      sunIntensity = 1.35;
      hemiIntensity = 0.58;
      fogDensity = 0.0022;
    }

    bgColor.setHex(skyHex);
    fogObj.color.setHex(fogHex);
    fogObj.density = fogDensity;
    this.sunLight.color.setHex(preset.sunHex);
    this.sunLight.intensity = sunIntensity;
    this.hemiLight.color.setHex(preset.hemiSkyHex);
    this.hemiLight.groundColor.setHex(preset.hemiGroundHex);
    this.hemiLight.intensity = hemiIntensity;

    if (this.rainLines) {
      this.rainLines.visible = this.phase === 'playing' && effWeather === 'rain';
    }
  }

  private clearProceduralWorld() {
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      disposeObject3D(child);
    }
    this.clearFx();
    this.terrainMesh = null;
    this.oceanMesh = null;
    this.zoneRingMesh = null;
    this.rainLines = null;
    this.rainPositions = null;
    this.buildings = [];
    this.vehicles = [];
    this.bots = [];
    this.botMeshPool = [];
    this.crates = [];
    this.lootChests = [];
    this.glooWallsList = [];
    this.groundLoot = [];
    this.liftPads = [];
    this.transportPlaneMesh = null;
    this.playerParachuteMesh = null;
    this.wildlife = [];
    this.crops = [];
    this.ragdolls = [];
    this.playerMesh = null;
    this.activeVehicle = null;
    this.playerEliminated = false;
    this.playerDeathTimer = 0;
    this.vehicleCollisionCooldown = 0;
    this.activeEmoteId = null;
    this.lastFootstepHalfCycle = -1;
    this.nearbyLootPrompt = '';
  }

  private clearFx() {
    for (let i = 0; i < this.tracers.length; i++) {
      this.tracers[i].active = false;
      this.tracers[i].life = 0;
      this.tracers[i].line.visible = false;
    }
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
      this.particles[i].life = 0;
      this.particles[i].mesh.visible = false;
    }
  }

  private recordMatchEvent(
    kind: MatchReplayEventKind,
    title: string,
    detail: string,
    x = this.playerX,
    z = this.playerZ
  ) {
    if (this.matchEvents.length >= 48) return;
    const timeSec = Math.max(0, Math.round((performance.now() - this.matchStartTime) / 1000));
    this.matchEvents.push({
      timeSec,
      kind,
      title,
      detail,
      sector: this.currentSector,
      x: Math.round(x),
      z: Math.round(z),
    });
  }

  private sampleHeight(x: number, z: number): number {
    return sampleMapTerrainHeight(x, z, this.terrainParams, this.worldConfig.mapId);
  }

  private buildProceduralWorld() {
    this.clearProceduralWorld();
    this.terrainParams = createTerrainParams(
      this.worldConfig.seed,
      this.worldConfig.roughness,
      this.worldConfig.structureDensity
    );
    const rng = mulberry32(this.terrainParams.seedInt ^ 0x9e3779b9);
    const biome = BIOMES[this.worldConfig.biome] || BIOMES.canyon_gold;
    const mapDef = getMapDef(this.worldConfig.mapId);

    // 1. Massive 1.28km x 1.28km Procedural Terrain Heightmap sculpting ALL 9 Districts simultaneously
    const segs = this.isSoftwareGl ? 72 : 160;
    const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const pos = terrainGeo.attributes.position;
    const vColors = new Float32Array(pos.count * 3);

    const cGrass = new THREE.Color(biome.grassHex);
    const cRidge = new THREE.Color(biome.ridgeHex);
    const cShore = new THREE.Color(biome.shoreHex);
    const cRoad = new THREE.Color(0x3a3f4a);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = this.sampleHeight(x, z);
      pos.setY(i, h);

      if (isProceduralRoad(x, z) && h > 0.35) {
        _color.copy(cRoad);
      } else if (h < 0.85) {
        _color.copy(cShore);
      } else if (h > 10.5) {
        _color.copy(cRidge);
      } else {
        const blend = Math.max(0, Math.min(1, (h - 0.85) / 9.65));
        _color.copy(cGrass).lerp(cRidge, blend * 0.48);
      }
      vColors[i * 3] = _color.r;
      vColors[i * 3 + 1] = _color.g;
      vColors[i * 3 + 2] = _color.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: textureLib.getTerrainTex(),
      bumpMap: textureLib.getTerrainBumpTex(),
      bumpScale: 0.42,
      vertexColors: true,
      roughness: 0.91,
      metalness: 0.04,
    });
    this.terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.worldGroup.add(this.terrainMesh);

    // 2. Realistic GTA-Grade Glossy Tropical Ocean Plane with Animated Ripple Bump Map
    const oceanMat = new THREE.MeshPhysicalMaterial({
      color: biome.oceanHex,
      bumpMap: textureLib.getWaterBumpTex(),
      bumpScale: 0.28,
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.92,
    });
    this.oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(2800, 2800), oceanMat);
    this.oceanMesh.rotation.x = -Math.PI / 2;
    this.oceanMesh.position.y = -0.35;
    this.worldGroup.add(this.oceanMesh);

    // Helper: check if (x,z) lies inside any of the 9 unified district pads
    const isNearAnyDistrict = (px: number, pz: number, radius: number): boolean => {
      for (let m = 0; m < GAME_MAPS.length; m++) {
        if (Math.hypot(px - GAME_MAPS[m].centerX, pz - GAME_MAPS[m].centerZ) < radius) return true;
      }
      return false;
    };

    // 3. Instanced Multi-Tier Photorealistic Foliage Trees across the 1.28km Mega-Island
    const treeCount = Math.floor((this.isSoftwareGl ? 150 : 380) * this.worldConfig.structureDensity);
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.38, 4.4, 7);
    const trunkMat = new THREE.MeshStandardMaterial({
      map: textureLib.getBarkTex(),
      bumpMap: textureLib.getBarkBumpTex(),
      bumpScale: 0.08,
      color: 0xb8a38f,
      roughness: 0.94,
      metalness: 0.02,
    });
    const canopyGeo = new THREE.DodecahedronGeometry(2.4, 1);
    const canopyMat = new THREE.MeshStandardMaterial({
      map: textureLib.getFoliageTex(),
      bumpMap: textureLib.getFoliageBumpTex(),
      bumpScale: 0.12,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02,
    });
    const upperCanopyGeo = new THREE.DodecahedronGeometry(1.65, 1);

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    const upperInst = new THREE.InstancedMesh(upperCanopyGeo, canopyMat, treeCount);
    const treeShadows = !this.isSoftwareGl && !this.isMobileDevice && this.settings.graphicsQuality === 'ultra';
    trunkInst.castShadow = treeShadows;
    canopyInst.castShadow = treeShadows;

    const palette = [0x2d4226, 0x364d2b, 0x283b22, 0x3f5230, 0x4a5934];
    let placedTrees = 0;
    let attempts = 0;
    while (placedTrees < treeCount && attempts < treeCount * 8) {
      attempts++;
      const tx = (rng() - 0.5) * (WORLD_SIZE - 150);
      const tz = (rng() - 0.5) * (WORLD_SIZE - 150);
      if (Math.hypot(tx, tz) > HALF_WORLD - 75) continue;
      if (isProceduralRoad(tx, tz) || isNearAnyDistrict(tx, tz, 64)) continue;
      const ty = this.sampleHeight(tx, tz);
      if (ty < 0.9) continue;

      const sc = 0.82 + rng() * 0.85;
      const yaw = rng() * Math.PI * 2;
      _euler.set(0, yaw, 0);
      _quat.setFromEuler(_euler);
      _mat4.compose(_v1.set(tx, ty + 2.1 * sc, tz), _quat, _v2.set(sc, sc, sc));
      trunkInst.setMatrixAt(placedTrees, _mat4);
      _mat4.compose(_v1.set(tx, ty + 4.8 * sc, tz), _quat, _v2.set(sc * 1.08, sc * 0.86, sc * 1.08));
      canopyInst.setMatrixAt(placedTrees, _mat4);
      _mat4.compose(_v1.set(tx, ty + 6.4 * sc, tz), _quat, _v2.set(sc * 0.95, sc * 0.85, sc * 0.95));
      upperInst.setMatrixAt(placedTrees, _mat4);

      _color.setHex(palette[placedTrees % palette.length]);
      canopyInst.setColorAt(placedTrees, _color);
      _color.multiplyScalar(1.08);
      upperInst.setColorAt(placedTrees, _color);
      placedTrees++;
    }
    trunkInst.count = placedTrees;
    canopyInst.count = placedTrees;
    upperInst.count = placedTrees;
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    upperInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    if (upperInst.instanceColor) upperInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    upperInst.computeBoundingSphere();
    this.worldGroup.add(trunkInst, canopyInst, upperInst);

    // 4. Instanced Rocks / Coastal Boulders
    const rockCount = this.isSoftwareGl ? 70 : 180;
    const rockGeo = new THREE.DodecahedronGeometry(1.35, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      map: textureLib.getSandstoneTex(),
      color: 0x9b8e80,
      roughness: 0.92,
      metalness: 0.04,
    });
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    let placedRocks = 0;
    for (let i = 0; i < rockCount * 3 && placedRocks < rockCount; i++) {
      const rx = (rng() - 0.5) * (WORLD_SIZE - 140);
      const rz = (rng() - 0.5) * (WORLD_SIZE - 140);
      if (Math.hypot(rx, rz) > HALF_WORLD - 55) continue;
      if (isProceduralRoad(rx, rz) || isNearAnyDistrict(rx, rz, 60)) continue;
      const ry = this.sampleHeight(rx, rz);
      if (ry < 0.1) continue;
      const s = 0.65 + rng() * 1.9;
      _euler.set(rng() * 3, rng() * 3, rng() * 3);
      _quat.setFromEuler(_euler);
      _mat4.compose(_v1.set(rx, ry + 0.32 * s, rz), _quat, _v2.set(s * 1.25, s * 0.72, s));
      rockInst.setMatrixAt(placedRocks, _mat4);
      placedRocks++;
    }
    rockInst.count = placedRocks;
    rockInst.instanceMatrix.needsUpdate = true;
    rockInst.computeBoundingSphere();
    this.worldGroup.add(rockInst);

    // 4b. UNIFIED 9-DISTRICT MEGA WORLD (All 9 iconic maps built simultaneously + connecting highways + streetlights!)
    const megaWorld = buildUnifiedMegaWorld(this.terrainParams, this.isSoftwareGl);
    this.worldGroup.add(megaWorld.group);
    megaWorld.colliders.forEach((col) => this.buildings.push(col));

    // 5. Roadside Highway Outposts & Rest Stops between Districts
    const wallMat = new THREE.MeshStandardMaterial({
      map: textureLib.getBuildingWallTex(),
      roughness: 0.84,
      metalness: 0.06,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: textureLib.getTerracottaTex(),
      roughness: 0.76,
      metalness: 0.08,
    });
    const accentRoofMat = new THREE.MeshStandardMaterial({
      map: textureLib.getCorrugatedMetalTex(),
      color: 0x334155,
      roughness: 0.55,
      metalness: 0.38,
    });

    const outpostBases = [
      { x: -148, z: -148 },
      { x: 148, z: -148 },
      { x: -148, z: 148 },
      { x: 148, z: 148 },
      { x: -155, z: 22 },
      { x: 155, z: -22 },
      { x: 24, z: -155 },
      { x: -24, z: 155 },
    ];
    const buildingsPerCluster = Math.max(1, Math.round(2 * this.worldConfig.structureDensity));

    outpostBases.forEach((base, idx) => {
      for (let b = 0; b < buildingsPerCluster; b++) {
        const bx = base.x + (rng() - 0.5) * 32;
        const bz = base.z + (rng() - 0.5) * 32;
        if (isProceduralRoad(bx, bz) || isNearAnyDistrict(bx, bz, 66)) continue;
        const by = this.sampleHeight(bx, bz);
        if (by < 0.7) continue;

        const w = 6.5 + rng() * 5.5;
        const d = 6.5 + rng() * 5.5;
        const h = 4.4 + rng() * 4.2;

        const bGroup = new THREE.Group();
        bGroup.position.set(bx, by, bz);

        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
        body.position.y = h / 2;
        body.castShadow = !this.isSoftwareGl;
        body.receiveShadow = true;
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.7, 0.55, d + 0.7),
          (idx + b) % 2 === 0 ? roofMat : accentRoofMat
        );
        roof.position.y = h + 0.28;
        bGroup.add(body, roof);

        this.worldGroup.add(bGroup);
        this.buildings.push({ x: bx, z: bz, halfW: w / 2 + 0.5, halfD: d / 2 + 0.5, height: h });
      }
    });

    // 4c. LIVING ECOSYSTEMS: Amazon Jungle, Nadi River + Bridges, Khet Farmland + Harvestable Crops, Wildlife Animals
    const eco = buildLivingEcosystems(
      (x, z) => this.sampleHeight(x, z),
      this.terrainParams.seedInt,
      this.isSoftwareGl
    );
    this.worldGroup.add(eco.group);
    this.wildlife = eco.animals;
    this.crops = eco.crops;
    eco.colliders.forEach((c) => this.buildings.push(c));

    // 4d. 3D Falling Rain Particle Streaks (activated smoothly during Dynamic Rain Weather)
    const rainDrops = this.isSoftwareGl ? 180 : 480;
    const rainPos = new Float32Array(rainDrops * 6);
    for (let i = 0; i < rainDrops; i++) {
      const rx = (rng() - 0.5) * 90;
      const ry = rng() * 38;
      const rz = (rng() - 0.5) * 90;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx - 0.18;
      rainPos[i * 6 + 4] = ry - 1.35;
      rainPos[i * 6 + 5] = rz - 0.1;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.42 });
    this.rainPositions = rainPos;
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.worldGroup.add(this.rainLines);

    // 6. Spawn Drivable Land, Air, Magic, Sea & Railway Vehicles across ALL 9 Districts, Tracks, Nadi & Samundar
    const makeSeatSlots = (vId: VehicleId): VehicleSeatSlot[] => {
      const count = vId === 'magic_broom' || vId === 'magic_carpet' ? 2 : 4;
      return Array.from({ length: count }, () => ({ occupant: null, name: null }));
    };

    const spawnVehicleAt = (
      vCfg: VehicleConfig,
      vx: number,
      vz: number,
      yaw: number,
      railOpts?: { onRail: boolean; railT: number; yOverride?: number; aiPatrol?: VehicleAiPatrol }
    ) => {
      const isBoat = vCfg.mobility === 'water';
      const vy =
        railOpts?.yOverride !== undefined
          ? railOpts.yOverride
          : isBoat
            ? Math.max(-0.35, this.sampleHeight(vx, vz))
            : this.sampleHeight(vx, vz);
      const mesh = createVehicleModel(vCfg.id);
      const alt0 = railOpts?.aiPatrol?.altitude ?? 0;
      mesh.position.set(vx, vy + alt0 + 0.05, vz);
      mesh.rotation.y = yaw;
      this.worldGroup.add(mesh);
      const seats = makeSeatSlots(vCfg.id);
      const heavyArmor =
        vCfg.id === 'train' || vCfg.id === 'dumper' || vCfg.id === 'firetruck' || vCfg.id === 'backhoe' || vCfg.id === 'ufo_saucer';
      const maxHp = heavyArmor ? 520 : vCfg.id === 'bus' || vCfg.id === 'harvester' ? 420 : 280;
      const maxArmor = heavyArmor ? 260 : vCfg.id === 'bus' || vCfg.id === 'helicopter' || vCfg.id === 'airplane' ? 180 : 120;
      this.vehicles.push({
        id: vCfg.id,
        cfg: vCfg,
        mesh,
        x: vx,
        y: vy,
        z: vz,
        altitude: alt0,
        yaw,
        speed: 0,
        steer: 0,
        driftSlip: 0,
        specialPhase: 0,
        specialActive: false,
        maxSeats: seats.length,
        seats,
        onRail: Boolean(railOpts?.onRail),
        railT: railOpts?.railT ?? 0,
        railDir: 1,
        hp: maxHp,
        maxHp,
        armor: maxArmor,
        maxArmor,
        destroyed: false,
        aiPatrol: railOpts?.aiPatrol,
      });
    };

    // Player's selected signature vehicle parked cleanly right next to spawn
    const equippedCfg = getVehicleConfig(this.selectedVehicle);
    if (equippedCfg.id === 'train') {
      const s0 = sampleRailAtT(0, (x, z) => this.sampleHeight(x, z));
      if (s0) {
        spawnVehicleAt(equippedCfg, s0.x, s0.z, s0.yaw, { onRail: true, railT: 0, yOverride: s0.y });
      } else {
        spawnVehicleAt(equippedCfg, mapDef.spawnX + 8.5, mapDef.spawnZ - 3.5, -0.45);
      }
    } else {
      spawnVehicleAt(equippedCfg, mapDef.spawnX + 8.5, mapDef.spawnZ - 3.5, -0.45);
    }

    // Dedicated Bastar Express Trains cruising smoothly along the steel railway loop!
    const railStartA = sampleRailAtT(0.02, (x, z) => this.sampleHeight(x, z));
    if (railStartA) {
      spawnVehicleAt(getVehicleConfig('train'), railStartA.x, railStartA.z, railStartA.yaw, {
        onRail: true,
        railT: 0.02,
        yOverride: railStartA.y,
        aiPatrol: { mode: 'rail', cx: 0, cz: 0, radius: 0, angle: 0, speed: 17, altitude: 0 },
      });
    }
    const railStartB = sampleRailAtT(0.52, (x, z) => this.sampleHeight(x, z));
    if (railStartB) {
      spawnVehicleAt(getVehicleConfig('train'), railStartB.x, railStartB.z, railStartB.yaw, {
        onRail: true,
        railT: 0.52,
        yOverride: railStartB.y,
        aiPatrol: { mode: 'rail', cx: 0, cz: 0, radius: 0, angle: 0, speed: 15, altitude: 0 },
      });
    }

    // Park 2 vehicles at each of the 9 districts (covering all 16 vehicle types!)
    GAME_MAPS.forEach((district, dIdx) => {
      const v1 = VEHICLES[dIdx % VEHICLES.length];
      const v2 = VEHICLES[(dIdx + 7) % VEHICLES.length];
      spawnVehicleAt(v1, district.spawnX - 10.5, district.spawnZ + 3.5, dIdx * 0.7);
      spawnVehicleAt(v2, district.centerX + 46, district.centerZ + 44, -dIdx * 0.5);
    });

    // Dedicated signature spawns + Live Moving Convoy & Air Targets (ideal for testing Vehicle Armor vs Chassis hits!)
    spawnVehicleAt(getVehicleConfig('airplane'), 18, -32, 0.35);
    spawnVehicleAt(getVehicleConfig('helicopter'), -22, 24, -0.4);
    spawnVehicleAt(getVehicleConfig('ufo_saucer'), mapDef.spawnX - 16, mapDef.spawnZ - 14, 0.2);
    spawnVehicleAt(getVehicleConfig('bus'), 36, 12, 1.57, {
      onRail: false,
      railT: 0,
      aiPatrol: { mode: 'loop', cx: 0, cz: 0, radius: 74, angle: 0.25, speed: 14, altitude: 0 },
    });
    spawnVehicleAt(getVehicleConfig('carbon_v12'), -55, 40, 0.8, {
      onRail: false,
      railT: 0,
      aiPatrol: { mode: 'loop', cx: 0, cz: 0, radius: 98, angle: 2.3, speed: 20, altitude: 0 },
    });
    spawnVehicleAt(getVehicleConfig('dumper'), 110, -70, -0.6, {
      onRail: false,
      railT: 0,
      aiPatrol: { mode: 'loop', cx: 88, cz: -75, radius: 48, angle: 1.1, speed: 11, altitude: 0 },
    });
    spawnVehicleAt(getVehicleConfig('ufo_saucer'), 0, 0, 0, {
      onRail: false,
      railT: 0,
      aiPatrol: { mode: 'loop', cx: 0, cz: 0, radius: 85, angle: 4.1, speed: 16, altitude: 18 },
    });
    spawnVehicleAt(getVehicleConfig('magic_broom'), -168, 138, 0.8);
    spawnVehicleAt(getVehicleConfig('magic_carpet'), 162, 142, -0.6);
    spawnVehicleAt(getVehicleConfig('boat'), getNadiCenterX(40), 40, 0);
    spawnVehicleAt(getVehicleConfig('boat'), -325, 345, 2.3);
    spawnVehicleAt(getVehicleConfig('boat'), 0, HALF_WORLD - 12, 0);
    spawnVehicleAt(getVehicleConfig('tractor'), 154, 152, 0.4);
    spawnVehicleAt(getVehicleConfig('harvester'), 174, -148, -0.3);

    // 6b. Procedurally Placed Walk-In Tactical Loot Houses + 30 Tier-Based Loot Chests inside Houses & Strategic Buildings
    const spawnLootChest = (cx: number, cz: number, tier: LootChestTier, yaw = 0, floorOffset = 0) => {
      const cy = this.sampleHeight(cx, cz) + floorOffset;
      const mesh = createLootChestMesh(tier);
      mesh.position.set(cx, cy, cz);
      mesh.rotation.y = yaw;
      this.worldGroup.add(mesh);

      const rangedPool = ARSENAL_WEAPONS.filter((w) => !w.melee);
      const tierPool =
        tier === 'legendary'
          ? rangedPool.filter((w) => w.rarity === 'MYTHIC' || w.rarity === 'LEGENDARY')
          : tier === 'epic'
            ? rangedPool.filter((w) => w.rarity === 'EPIC' || w.rarity === 'LEGENDARY')
            : tier === 'rare'
              ? rangedPool.filter((w) => w.rarity === 'RARE' || w.rarity === 'EPIC')
              : rangedPool.filter((w) => w.rarity === 'COMMON' || w.rarity === 'RARE');
      const finalPool = tierPool.length > 0 ? tierPool : rangedPool;
      const wPick = finalPool[Math.floor(rng() * finalPool.length)];
      this.lootChests.push({
        id: this.chestSeq++,
        tier,
        x: cx,
        y: cy,
        z: cz,
        mesh,
        opened: false,
        openAnim: 0,
        weaponId: wPick.id,
        medkits: tier === 'legendary' ? 3 : tier === 'epic' ? 2 : 1,
        gloo: tier === 'legendary' ? 4 : tier === 'epic' ? 3 : tier === 'rare' ? 2 : 1,
        armor: tier === 'legendary' ? 85 : tier === 'epic' ? 60 : tier === 'rare' ? 40 : 25,
        ammo: tier === 'legendary' ? 120 : tier === 'epic' ? 90 : tier === 'rare' ? 65 : 45,
      });
    };

    const houseFloorMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const spawnWalkInLootHouse = (hx: number, hz: number, yaw: number, tier: LootChestTier) => {
      const hy = this.sampleHeight(hx, hz);
      if (hy < 0.7) return;
      const houseGroup = new THREE.Group();
      houseGroup.position.set(hx, hy, hz);
      houseGroup.rotation.y = yaw;

      // Concrete interior floor pad (shared material for draw-call efficiency)
      const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 6.4), houseFloorMat);
      floor.position.y = 0.12;
      floor.receiveShadow = true;

      // 3 Walk-In Walls (Back, Left, Right) — open wide front doorway so player enters freely!
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 0.35), wallMat);
      backWall.position.set(0, 1.9, -3.0);
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 6.2), wallMat);
      leftWall.position.set(-3.45, 1.9, 0);
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 6.2), wallMat);
      rightWall.position.set(3.45, 1.9, 0);
      // Front doorway header lintel & pillars
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.9, 0.35), wallMat);
      lintel.position.set(0, 3.25, 3.0);
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.6, 0.35), wallMat);
      pillarL.position.set(-2.65, 1.9, 3.0);
      const pillarR = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.6, 0.35), wallMat);
      pillarR.position.set(2.65, 1.9, 3.0);

      // Pitched tactical roof
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(5.6, 1.8, 4),
        tier === 'legendary' || tier === 'epic' ? accentRoofMat : roofMat
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.55;

      houseGroup.add(floor, backWall, leftWall, rightWall, lintel, pillarL, pillarR, roof);
      this.worldGroup.add(houseGroup);

      // Place Tier-Based Loot Chest right inside the back of the house!
      const localZ = -1.6;
      const worldChestX = hx + Math.sin(yaw) * localZ;
      const worldChestZ = hz + Math.cos(yaw) * localZ;
      spawnLootChest(worldChestX, worldChestZ, tier, yaw, 0.24);
    };

    // Place 1 Walk-In Loot House right near Player Spawn so it's immediately discoverable!
    spawnWalkInLootHouse(mapDef.spawnX - 13.5, mapDef.spawnZ + 11.5, 0.65, 'epic');

    // Place Walk-In Loot Houses + Strategic Building Chests across ALL 9 Districts!
    const chestTierCycle: LootChestTier[] = ['common', 'rare', 'epic', 'legendary'];
    GAME_MAPS.forEach((district, idx) => {
      const houseTier = chestTierCycle[(idx + 1) % chestTierCycle.length];
      const angA = idx * 0.78 + 0.5;
      spawnWalkInLootHouse(
        district.centerX + Math.cos(angA) * 34,
        district.centerZ + Math.sin(angA) * 34,
        angA + Math.PI,
        houseTier
      );

      // Strategic landmark courtyard / porch chests (2 per district)
      const tierB = chestTierCycle[(idx + 2) % chestTierCycle.length];
      const tierC = chestTierCycle[(idx + 3) % chestTierCycle.length];
      spawnLootChest(district.centerX + 18, district.centerZ - 16, tierB, idx * 0.5);
      spawnLootChest(district.centerX - 19, district.centerZ + 15, tierC, -idx * 0.6);
    });

    // 7. Spawn Supply Crates across all 9 Districts + Highway Intersections (24 crates)
    GAME_MAPS.forEach((district) => {
      this.spawnSupplyCrate(district.centerX + 26, district.centerZ + 32, false);
      this.spawnSupplyCrate(district.centerX - 28, district.centerZ - 26, false);
    });
    for (let c = 0; c < 6; c++) {
      const ang = (c / 6) * Math.PI * 2 + 0.35;
      this.spawnSupplyCrate(Math.cos(ang) * 172, Math.sin(ang) * 172, false);
    }

    // 7b. Spawn 56+ Dedicated 3D Map Guns (heroes can spot & pick up!) + 60+ Tactical Supplies across all 9 Districts
    const nonMeleeGuns = ARSENAL_WEAPONS.filter((w) => !w.melee);
    const mapGunsCount = this.isSoftwareGl ? 32 : 56;
    for (let g = 0; g < mapGunsCount; g++) {
      let gx = 0;
      let gz = 0;
      if (g < 6) {
        // Place 6 high-visibility 3D guns right around the Spawn Plaza so heroes can immediately pick them up!
        const ang = (g / 6) * Math.PI * 2 + 0.3;
        const r = 6.5 + (g % 2) * 5.2;
        gx = mapDef.spawnX + Math.cos(ang) * r;
        gz = mapDef.spawnZ + Math.sin(ang) * r;
      } else {
        const dObj = GAME_MAPS[g % GAME_MAPS.length];
        const ang = rng() * Math.PI * 2;
        const r = 10 + rng() * 68;
        gx = dObj.centerX + Math.cos(ang) * r;
        gz = dObj.centerZ + Math.sin(ang) * r;
      }
      const chosenGun = nonMeleeGuns[Math.floor(rng() * nonMeleeGuns.length)];
      this.spawnGroundLoot(gx, gz, 'weapon', rng, chosenGun.id);
    }

    const supplyKinds: GroundLootKind[] = ['ammo', 'medkit', 'gloo', 'armor', 'helmet', 'bag', 'gold'];
    const totalSupplies = this.isSoftwareGl ? 42 : 68;
    for (let l = 0; l < totalSupplies; l++) {
      let lx = 0;
      let lz = 0;
      if (l < 7) {
        const ang = (l / 7) * Math.PI * 2 + 0.15;
        const r = 9 + rng() * 18;
        lx = mapDef.spawnX + Math.cos(ang) * r;
        lz = mapDef.spawnZ + Math.sin(ang) * r;
      } else {
        const dObj = GAME_MAPS[l % GAME_MAPS.length];
        const ang = rng() * Math.PI * 2;
        const r = 14 + rng() * 72;
        lx = dObj.centerX + Math.cos(ang) * r;
        lz = dObj.centerZ + Math.sin(ang) * r;
      }
      const kind = supplyKinds[l % supplyKinds.length];
      this.spawnGroundLoot(lx, lz, kind, rng);
    }

    // 7c. Spawn 10 3D Tactical Lift Pads (Spawn Plaza + all 9 District Centers) for rooftop/aerial jet-lifts!
    const spawnLiftPad = (px: number, pz: number) => {
      const py = this.sampleHeight(px, pz);
      if (py < 0.25) return;
      const mesh = createLiftPadMesh();
      mesh.position.set(px, py + 0.04, pz);
      this.worldGroup.add(mesh);
      this.liftPads.push({ x: px, y: py, z: pz, mesh });
    };
    spawnLiftPad(mapDef.spawnX + 10.5, mapDef.spawnZ - 8.5);
    GAME_MAPS.forEach((district, idx) => {
      const ang = idx * 0.9 + 0.4;
      spawnLiftPad(district.centerX + Math.cos(ang) * 18, district.centerZ + Math.sin(ang) * 18);
    });

    // 8. Spawn Player Character with Full Wardrobe + Attachable 3D Parachute Canopy
    this.playerX = mapDef.spawnX;
    this.playerZ = mapDef.spawnZ;
    this.playerY = this.sampleHeight(this.playerX, this.playerZ);
    this.playerVy = 0;
    this.playerYaw = Math.atan2(this.playerX - mapDef.centerX, this.playerZ - mapDef.centerZ);
    this.playerPitch = 0.08;
    this.playerMesh = createCharacterModel(this.selectedHero, {
      weaponDef: this.activeWeapons[this.weaponIdx],
      weaponSkin: this.selectedSkin,
      wardrobe: this.wardrobe,
    });
    this.playerParachuteMesh = createParachuteCanopyMesh(0xf59e0b, 0x0ea5e9);
    this.playerParachuteMesh.visible = false;
    this.playerMesh.add(this.playerParachuteMesh);
    this.playerMesh.position.set(this.playerX, this.playerY, this.playerZ);
    this.worldGroup.add(this.playerMesh);

    // 9. 100-PLAYER BATTLE ROYALE (99 Intelligent AI Bots + 1 Player) with 24-Mesh LOD Pool!
    const botCount = this.gameMode === 'OPENWORLD' ? 24 : this.gameMode === 'BLITZ' ? 39 : 99;
    const heroPool: HeroId[] = ['cyber_frost', 'royal_dj', 'blue_phantom', 'crimson_ember', 'vanguard_recon'];

    // Create smart 3D character mesh pool (24 meshes dynamically bound to nearest 24 alive bots)
    const poolSize = this.isSoftwareGl ? 14 : 24;
    for (let p = 0; p < poolSize; p++) {
      const heroId = heroPool[p % heroPool.length];
      const mesh = createCharacterModel(heroId, {
        weaponDef: ARSENAL_WEAPONS[(p * 7) % ARSENAL_WEAPONS.length],
        weaponSkin: p % 2 === 0 ? 'crimson_fury' : 'matte',
      });
      mesh.visible = false;
      const telegraphRing = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.92, 20),
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
        })
      );
      telegraphRing.rotation.x = -Math.PI / 2;
      telegraphRing.position.y = 0.08;
      mesh.add(telegraphRing);

      const chuteColors = [0xef4444, 0x38bdf8, 0xa855f7, 0x10b981, 0xf97316];
      const parachuteMesh = createParachuteCanopyMesh(chuteColors[p % chuteColors.length], 0xf8fafc);
      parachuteMesh.visible = false;
      mesh.add(parachuteMesh);

      this.worldGroup.add(mesh);
      this.botMeshPool.push({ mesh, telegraphRing, parachuteMesh, heroId, assignedBotId: null });
    }

    for (let i = 0; i < botCount; i++) {
      let bx = 0;
      let bz = 0;
      if (i < 6) {
        const ang = (i / 6) * Math.PI * 2 + 0.4;
        const dist = 36 + rng() * 44;
        bx = mapDef.centerX + Math.cos(ang) * dist;
        bz = mapDef.centerZ + Math.sin(ang) * dist;
      } else {
        const distObj = GAME_MAPS[i % GAME_MAPS.length];
        const ang = rng() * Math.PI * 2;
        const dist = 20 + rng() * 115;
        bx = distObj.centerX + Math.cos(ang) * dist;
        bz = distObj.centerZ + Math.sin(ang) * dist;
      }
      const by = this.sampleHeight(bx, bz);
      const heroId = heroPool[i % heroPool.length];
      const wDef = ARSENAL_WEAPONS[(i * 5) % (ARSENAL_WEAPONS.length - 6)];
      const baseName = BOT_CALLSIGNS[i % BOT_CALLSIGNS.length];
      const name = i >= BOT_CALLSIGNS.length ? `${baseName}_${i + 1}` : baseName;

      this.bots.push({
        id: i + 1,
        name,
        heroId,
        x: bx,
        y: by,
        z: bz,
        yaw: rng() * Math.PI * 2,
        hp: 100,
        maxHp: 100,
        alive: true,
        weaponDef: wDef,
        fireCooldown: 1.4 + rng() * 1.4,
        windupTimer: 0,
        patrolX: bx + (rng() - 0.5) * 110,
        patrolZ: bz + (rng() - 0.5) * 110,
        strafeSign: rng() > 0.5 ? 1 : -1,
        animTime: rng() * 10,
        crouching: false,
        medkits: 2,
        healTimer: 0,
        glooCooldown: 0,
        tacticalState: 'roam',
        botCombatTimer: 3.5 + rng() * 9.0,
      });
    }

    // 10. Dynamic Safe Zone Energy Wall scaled to the 1.28km Mega-Island
    const zoneGeo = new THREE.CylinderGeometry(1, 1, 110, 64, 1, true);
    const zoneMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.zoneRingMesh = new THREE.Mesh(zoneGeo, zoneMat);
    this.zoneRingMesh.position.set(0, 48, 0);
    this.zoneRadius = this.gameMode === 'BLITZ' ? 380 : 600;
    this.zoneTargetRadius = 42;
    this.zoneRingMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);
    this.zoneRingMesh.visible = this.gameMode !== 'OPENWORLD';
    this.worldGroup.add(this.zoneRingMesh);

    this.applyAtmosphere();

    // Pre-compile scene shaders right after world assembly to prevent first-shot/first-bloom GPU stalls
    if (!this.isSoftwareGl && !this.contextLost) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore non-fatal compile warnings on older drivers
      }
    }
  }

  private spawnGroundLoot(
    x: number,
    z: number,
    kind: GroundLootKind,
    rng: () => number,
    explicitWeaponId?: string
  ) {
    const y = this.sampleHeight(x, z);
    if (y < 0.25) return;
    const colorMap: Record<GroundLootKind, number> = {
      weapon: 0xf59e0b,
      ammo: 0xeab308,
      medkit: 0x10b981,
      gloo: 0x38bdf8,
      armor: 0x6366f1,
      helmet: 0xa855f7,
      bag: 0xf97316,
      gold: 0xfacc15,
    };

    let label = kind.toUpperCase();
    let weaponId: string | undefined;
    let weaponDef: ArsenalWeaponDef | undefined;
    let amount = 1;
    let colorHex = colorMap[kind];

    if (kind === 'weapon') {
      const w = explicitWeaponId
        ? getWeaponById(explicitWeaponId)
        : ARSENAL_WEAPONS[Math.floor(rng() * ARSENAL_WEAPONS.length)];
      weaponId = w.id;
      weaponDef = w;
      label = w.name;
      colorHex = RARITY_LOOT_COLORS[w.rarity] ?? 0xf59e0b;
    } else if (kind === 'ammo') {
      amount = 45;
      label = 'AMMO CRATE (+45)';
    } else if (kind === 'gloo') {
      amount = 2;
      label = 'GLOO WALLS (+2)';
    } else if (kind === 'gold') {
      amount = 50;
      label = 'GOLD STASH';
    } else if (kind === 'armor') {
      amount = 55;
      label = 'ARMOR REPAIR (+55)';
    } else if (kind === 'medkit') {
      amount = 1;
      label = 'MEDKIT (+1)';
    } else if (kind === 'helmet') {
      amount = 1;
      label = 'BALLISTIC HELM (+25 SHIELD)';
    } else if (kind === 'bag') {
      amount = 30;
      label = 'TACTICAL PACK (+AMMO)';
    }

    const mesh = createGroundLootMesh(kind, colorHex, weaponDef);
    mesh.position.set(x, y, z);
    this.worldGroup.add(mesh);

    this.groundLoot.push({
      id: this.lootSeq++,
      kind,
      label,
      weaponId,
      amount,
      mesh,
      x,
      y,
      z,
      collected: false,
    });
  }

  private spawnSupplyCrate(x: number, z: number, dropFromSky: boolean) {
    const targetY = this.sampleHeight(x, z);
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.1, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.3 })
    );
    box.position.y = 0.55;
    box.castShadow = !this.isSoftwareGl;
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.2, 1.48),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.5 })
    );
    lid.position.y = 1.15;
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.32, 26, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: dropFromSky ? 0.42 : 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beacon.position.y = 13;
    g.add(box, lid, beacon);
    const startY = dropFromSky ? targetY + 34 : targetY;
    g.position.set(x, startY, z);
    this.worldGroup.add(g);

    this.crates.push({
      mesh: g,
      x,
      z,
      y: startY,
      collected: false,
      falling: dropFromSky,
      targetY,
      beacon,
    });
  }

  // ==================== PUBLIC API FOR REACT UI ====================
  public setMinimapCanvas(canvas: HTMLCanvasElement | null) {
    this.minimapCanvas = canvas;
    if (canvas) {
      this.drawMinimap();
    }
  }

  public exitPointerLock() {
    this.exitCanvasPointerLock();
  }

  public setLobbyCameraMode(mode: LobbyCameraMode) {
    this.lobbyCamMode = mode;
  }

  public toggleAutoSprintLock() {
    if (this.phase !== 'playing' || this.playerEliminated) return;
    this.autoSprintLocked = !this.autoSprintLocked;
    audioFX.click();
    this.callbacks.onToast(this.autoSprintLocked ? 'AUTO-SPRINT ENGAGED' : 'AUTO-SPRINT OFF');
    this.emitHudSnapshot();
  }

  public callTacticalSupplyDrop() {
    if (this.phase !== 'playing' || this.playerEliminated || this.matchStage === 'flyby') return;
    if (this.supplyDropCooldown > 0) {
      this.callbacks.onToast(`SUPPLY FLARE RECHARGING (${Math.ceil(this.supplyDropCooldown)}s)`);
      return;
    }
    const dist = 12;
    const dx = Math.max(-HALF_WORLD + 32, Math.min(HALF_WORLD - 32, this.playerX - Math.sin(this.playerYaw) * dist));
    const dz = Math.max(-HALF_WORLD + 32, Math.min(HALF_WORLD - 32, this.playerZ - Math.cos(this.playerYaw) * dist));
    this.spawnSupplyCrate(dx, dz, true);
    this.supplyDropCooldown = this.supplyDropMaxCooldown;
    audioFX.dispatchPing();
    haptics.tacticalTap();
    this.callbacks.onToast('SUPPLY FLARE LAUNCHED — AIRDROP INBOUND');
    this.drawMinimap();
    this.emitHudSnapshot();
  }

  public setMapWaypoint(x: number, z: number) {
    const cx = Math.max(-HALF_WORLD + 24, Math.min(HALF_WORLD - 24, x));
    const cz = Math.max(-HALF_WORLD + 24, Math.min(HALF_WORLD - 24, z));
    this.mapWaypoint = { x: cx, z: cz };

    if (!this.waypointBeaconMesh) {
      const group = new THREE.Group();
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.55, 85, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      beam.position.y = 42.5;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.55, 24),
        new THREE.MeshBasicMaterial({
          color: 0x6ee7b7,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.28;
      group.add(beam, ring);
      this.waypointBeaconMesh = group;
      this.worldGroup.add(group);
    }
    const gy = this.sampleHeight(cx, cz);
    this.waypointBeaconMesh.position.set(cx, gy, cz);
    this.waypointBeaconMesh.visible = true;
    audioFX.dispatchPing();
    const distM = Math.round(Math.hypot(cx - this.playerX, cz - this.playerZ));
    this.callbacks.onToast(`WAYPOINT PINNED (${distM}m)`);
    this.drawMinimap();
    this.emitHudSnapshot();
  }

  public clearMapWaypoint() {
    this.mapWaypoint = null;
    if (this.waypointBeaconMesh) {
      this.waypointBeaconMesh.visible = false;
    }
    this.drawMinimap();
    this.emitHudSnapshot();
  }

  public getTacticalMapSnapshot(): TacticalMapSnapshot {
    const railTrack = getRailwayTrack();
    const rawSamples = railTrack?.samples ?? [];
    const railPoints: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < rawSamples.length; i += 4) {
      railPoints.push({ x: rawSamples[i].x, z: rawSamples[i].z });
    }

    const vehicles: TacticalMapSnapshot['vehicles'] = [];
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (!v.destroyed) {
        vehicles.push({ x: v.x, z: v.z, name: v.cfg.name, mobility: v.cfg.mobility });
      }
    }

    const crates: TacticalMapSnapshot['crates'] = [];
    for (let i = 0; i < this.crates.length; i++) {
      const c = this.crates[i];
      if (!c.collected) crates.push({ x: c.x, z: c.z, falling: c.falling });
    }

    const lootChests: TacticalMapSnapshot['lootChests'] = [];
    for (let i = 0; i < this.lootChests.length; i++) {
      const ch = this.lootChests[i];
      if (!ch.opened) lootChests.push({ x: ch.x, z: ch.z, tier: ch.tier });
    }

    const bots: TacticalMapSnapshot['bots'] = [];
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (b.alive && Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 280) {
        bots.push({ x: b.x, z: b.z });
      }
    }

    return {
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.activeVehicle ? this.activeVehicle.yaw - Math.PI : this.playerYaw,
      activeMapId: this.worldConfig.mapId,
      sector: this.currentSector,
      biome: this.worldConfig.biome,
      mode: this.gameMode,
      zoneRadius: this.zoneRadius,
      waypoint: this.mapWaypoint ? { ...this.mapWaypoint } : null,
      vehicles,
      crates,
      lootChests,
      bots,
      railPoints,
    };
  }

  public updateLoadout(opts: { hero?: HeroId; vehicle?: VehicleId; skin?: SkinId; mode?: GameMode }) {
    let changedLobby = false;
    if (opts.hero && opts.hero !== this.selectedHero) {
      this.selectedHero = opts.hero;
      changedLobby = true;
    }
    if (opts.vehicle && opts.vehicle !== this.selectedVehicle) {
      this.selectedVehicle = opts.vehicle;
      changedLobby = true;
    }
    if (opts.skin && opts.skin !== this.selectedSkin) {
      this.selectedSkin = opts.skin;
      changedLobby = true;
    }
    if (opts.mode) {
      this.gameMode = opts.mode;
    }
    if (changedLobby) {
      this.rebuildLobbyLoadout();
      if (this.playerMesh && this.phase === 'playing') {
        equipCharacterWeapon(this.playerMesh, this.activeWeapons[this.weaponIdx], this.selectedSkin);
      }
    }
  }

  public updateWardrobe(next: PlayerWardrobe) {
    this.wardrobe = {
      ...next,
      weaponSlots: [...next.weaponSlots] as [string, string, string],
      equippedEmotes: [...next.equippedEmotes],
    };
    this.syncActiveWeaponsFromWardrobe();
    this.rebuildLobbyLoadout();

    if (this.phase === 'playing' || this.phase === 'paused') {
      const armorDef = getArmorById(this.wardrobe.armorId);
      this.maxArmorHp = armorDef.maxArmor;
      this.armorHp = Math.min(this.maxArmorHp, Math.max(this.armorHp, armorDef.maxArmor));

      if (this.playerMesh && !this.activeVehicle) {
        const px = this.playerMesh.position.x;
        const py = this.playerMesh.position.y;
        const pz = this.playerMesh.position.z;
        const ry = this.playerMesh.rotation.y;
        this.worldGroup.remove(this.playerMesh);
        disposeObject3D(this.playerMesh);
        this.playerMesh = createCharacterModel(this.selectedHero, {
          weaponDef: this.activeWeapons[this.weaponIdx],
          weaponSkin: this.selectedSkin,
          wardrobe: this.wardrobe,
        });
        this.playerMesh.position.set(px, py, pz);
        this.playerMesh.rotation.y = ry;
        this.worldGroup.add(this.playerMesh);
      }
      this.emitHudSnapshot();
    }
  }

  public triggerEmote(emoteId: string) {
    const emote = getEmoteById(emoteId);
    if (this.phase === 'lobby') {
      this.lobbyEmoteId = emote.id;
      this.lobbyEmoteElapsed = 0;
      this.lobbyEmoteDuration = emote.duration;
      audioFX.dispatchPing();
      return;
    }
    if (this.phase === 'playing' && !this.activeVehicle && !this.playerEliminated) {
      this.activeEmoteId = emote.id;
      this.activeEmoteElapsed = 0;
      this.activeEmoteDuration = emote.duration;
      audioFX.dispatchPing();
      haptics.tacticalTap();
      this.callbacks.onToast(`EMOTE: ${emote.name}`);
      this.emitHudSnapshot();
    }
  }

  public deployGlooWall() {
    if (this.phase !== 'playing' || this.playerEliminated || this.matchStage === 'flyby' || this.activeVehicle) return;
    if (this.glooWallsCount <= 0) {
      this.callbacks.onToast('NO GLOO WALLS LEFT — LOOT CRATES');
      return;
    }
    this.glooWallsCount--;
    const gx = this.playerX - Math.sin(this.playerYaw) * 3.6;
    const gz = this.playerZ - Math.cos(this.playerYaw) * 3.6;
    const gy = this.sampleHeight(gx, gz);
    this.spawnGlooWallAt(gx, gy, gz, this.playerYaw, this.wardrobe.glooSkinId);
    audioFX.dispatchPing();
    haptics.tacticalTap();
    this.callbacks.onMissionProgress?.('gloo_deployed', 1);
    const gSkin = getGlooSkinById(this.wardrobe.glooSkinId);
    this.callbacks.onToast(`GLOO WALL DEPLOYED (${gSkin.name})`);
    this.emitHudSnapshot();
  }

  private spawnGlooWallAt(x: number, y: number, z: number, yaw: number, skinId: string) {
    // Cap total active gloo walls to keep mobile frame rate crisp
    if (this.glooWallsList.length >= 16) {
      const oldest = this.glooWallsList.shift();
      if (oldest) {
        this.worldGroup.remove(oldest.mesh);
        disposeObject3D(oldest.mesh);
      }
    }
    const mesh = createGlooWallMesh(skinId);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    this.worldGroup.add(mesh);
    this.glooWallsList.push({
      mesh,
      x,
      z,
      yaw,
      hp: 260,
      life: 32,
    });
  }

  public setMobileAltitude(dir: 'up' | 'down' | 'none') {
    this.mobileAscend = dir === 'up';
    this.mobileDescend = dir === 'down';
  }

  public applySettings(next: GameSettings) {
    this.settings = { ...next };
    if (!this.activeVehicle) {
      this.vehicleCamMode = next.defaultVehicleCam;
    }
    haptics.setEnabled(next.hapticsEnabled);
    const dpr = window.devicePixelRatio || 1;
    const mobileCap = this.isMobileDevice ? 1.25 : 1.75;
    let targetRatio = 1;
    let exposure = 0.96;
    let shadowSize = 1024;
    if (next.graphicsQuality === 'low') {
      targetRatio = 0.75;
      shadowSize = 512;
      exposure = 0.92;
    } else if (next.graphicsQuality === 'medium') {
      targetRatio = Math.min(dpr, 1.05);
      shadowSize = 1024;
      exposure = 0.95;
    } else if (next.graphicsQuality === 'high') {
      targetRatio = Math.min(dpr, Math.min(1.4, mobileCap));
      shadowSize = this.isMobileDevice ? 1024 : 2048;
      exposure = 0.98;
    } else {
      targetRatio = Math.min(dpr, mobileCap);
      shadowSize = this.isMobileDevice ? 1024 : 2048;
      exposure = 1.0;
    }
    const clampedRatio = this.isSoftwareGl ? 1 : targetRatio;
    this.basePixelRatio = clampedRatio;
    this.drsScale = 1;
    this.renderer.setPixelRatio(clampedRatio);
    this.renderer.toneMappingExposure = exposure;
    if (this.composer) {
      this.composer.setPixelRatio(clampedRatio);
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = !this.isSoftwareGl && next.hdrBloom && next.graphicsQuality !== 'low';
      this.bloomPass.strength = Math.max(0.05, Math.min(0.55, next.bloomStrength));
    }
    if (this.gradePass) {
      this.gradePass.enabled = !this.isSoftwareGl && next.cinematicGrade && next.graphicsQuality !== 'low';
      if (this.gradePass.uniforms?.uSharpen) {
        this.gradePass.uniforms.uSharpen.value =
          next.graphicsQuality === 'ultra' ? 0.28 : next.graphicsQuality === 'high' ? 0.22 : 0.14;
      }
    }
    if (this.fxaaPass) {
      this.fxaaPass.enabled = !this.isSoftwareGl && next.graphicsQuality !== 'low';
    }
    this.syncPostFxResolution(
      Math.max(1, this.container.clientWidth),
      Math.max(1, this.container.clientHeight),
      clampedRatio
    );

    const enableShadows = !this.isSoftwareGl && next.shadowsEnabled && next.graphicsQuality !== 'low';
    this.renderer.shadowMap.enabled = enableShadows;
    this.sunLight.castShadow = enableShadows;
    if (this.sunLight.shadow.mapSize.x !== shadowSize) {
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }
  }

  public getTelemetry(): EngineTelemetry {
    return { ...this.telemetry };
  }

  public fastTravelToDistrict(mapId: GameMapId) {
    const mapDef = getMapDef(mapId);
    this.worldConfig.mapId = mapId;
    if (this.phase !== 'playing' && this.phase !== 'paused') return;

    // Ensure fast travel transitions cleanly into active ground combat even from flyby/staging/skydive
    if (this.matchStage !== 'combat') {
      this.matchStage = 'combat';
      this.stageCountdown = 0;
      if (this.playerParachuteMesh) this.playerParachuteMesh.visible = false;
      this.camera.fov = this.settings.fov;
      this.camera.updateProjectionMatrix();
    }

    const tx = mapDef.spawnX;
    const tz = mapDef.spawnZ;
    const ty = this.sampleHeight(tx, tz);

    if (this.activeVehicle) {
      this.activeVehicle.x = tx;
      this.activeVehicle.z = tz;
      this.activeVehicle.y = ty;
      this.activeVehicle.altitude = 0;
      this.activeVehicle.speed = 0;
      this.activeVehicle.yaw = Math.atan2(mapDef.centerX - tx, mapDef.centerZ - tz);
      this.activeVehicle.mesh.position.set(tx, ty + 0.05, tz);
      this.activeVehicle.mesh.rotation.set(0, this.activeVehicle.yaw, 0, 'YXZ');
    }

    this.playerX = tx;
    this.playerY = ty;
    this.playerZ = tz;
    this.playerVy = 0;
    this.onGround = true;
    this.autoSprintLocked = false;
    this.playerYaw = Math.atan2(tx - mapDef.centerX, tz - mapDef.centerZ);
    if (this.playerMesh && !this.activeVehicle) {
      this.playerMesh.position.set(tx, ty, tz);
      this.playerMesh.rotation.y = this.playerYaw + Math.PI;
    }
    this.currentSector = mapDef.name;
    this.updateGameplayCamera(0.016);
    audioFX.dispatchPing();
    this.callbacks.onToast(`FAST TRAVEL: ${mapDef.name}`);
    this.drawMinimap();
    this.emitHudSnapshot();
  }

  public regenerateWorld(cfg: WorldGenConfig) {
    const onlyMapChanged =
      cfg.seed === this.worldConfig.seed &&
      cfg.roughness === this.worldConfig.roughness &&
      cfg.structureDensity === this.worldConfig.structureDensity &&
      cfg.biome === this.worldConfig.biome &&
      cfg.mapId !== this.worldConfig.mapId;

    this.worldConfig = { ...cfg };
    this.weatherOverride = 'biome';
    this.terrainParams = createTerrainParams(cfg.seed, cfg.roughness, cfg.structureDensity);
    this.applyAtmosphere();

    if (this.phase === 'playing' || this.phase === 'paused') {
      if (onlyMapChanged) {
        this.fastTravelToDistrict(cfg.mapId);
      } else {
        this.buildProceduralWorld();
        this.callbacks.onToast(`MEGA WORLD REGENERATED // SEED ${cfg.seed}`);
      }
    }
  }

  public startMatch(mode?: GameMode) {
    if (mode) this.gameMode = mode;
    audioFX.click();
    this.syncActiveWeaponsFromWardrobe();
    this.weatherOverride = 'biome';
    this.weatherCycleState = 'clear';
    this.weatherCycleTimer = 46;
    this.weatherMissionAccum = 0;
    this.vehicleDistanceAccum = 0;
    this.meleeSwingTimer = 0;
    this.activeEmoteId = null;
    this.hp = 100;
    this.maxHp = 100;
    this.ep = 40;
    this.maxEp = 100;
    this.epRegenAccum = 0;
    const armorDef = getArmorById(this.wardrobe.armorId);
    const bagDef = getBagById(this.wardrobe.bagId);
    const heroArmorBonus = this.selectedHero === 'crimson_titan' ? 25 : this.selectedHero === 'aero_bot' ? 15 : 0;
    this.maxArmorHp = armorDef.maxArmor + heroArmorBonus;
    this.armorHp = this.maxArmorHp;
    this.kills = 0;
    this.matchDamageDealt = 0;
    this.medkits = 3 + (bagDef.level >= 3 ? 1 : 0) + (this.selectedHero === 'sakura_rose' ? 1 : 0);
    this.bandages = 4 + (bagDef.level >= 2 ? 2 : 0);
    this.energyDrinks = 2 + (bagDef.level >= 3 ? 1 : 0);
    this.armorKits = 2;
    this.glooWallsCount = 4 + (bagDef.level >= 3 ? 2 : 0) + (this.selectedHero === 'blossom_valkyrie' ? 1 : 0);
    this.liftCooldown = 0;
    this.liftMaxCooldown = 3.5;
    this.nearLiftPad = false;
    this.stance = 'STAND';
    this.weaponIdx = 0;
    this.weaponAmmo = this.activeWeapons.map((w) => w.magSize);
    this.weaponReserve = this.activeWeapons.map((w) =>
      w.melee ? w.maxReserve : Math.round(w.maxReserve * (1 + bagDef.capacityBonus / 240))
    );
    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.damageFlash = 0;
    this.playerEliminated = false;
    this.playerDeathTimer = 0;
    this.vehicleCollisionCooldown = 0;
    this.mobileAscend = false;
    this.mobileDescend = false;
    this.mobileHandbrake = false;
    this.handbrakePulseTimer = 0;
    this.driftSmokeAccum = 0;
    this.stopKillcamReplay();
    this.killcamCursor = 0;
    this.killcamCount = 0;
    this.killcamSampleAccum = 0;
    this.killcamFiredFlag = false;
    this.killcamHitFlag = false;
    this.lastAttacker = null;
    this.frozenDeathReplay = null;
    this.zoneTimer = this.gameMode === 'BLITZ' ? 180 : 320;
    this.zonePausedTimer = 0;
    this.currentSector = getMapDef(this.worldConfig.mapId).name;
    this.matchStartTime = performance.now();
    this.matchEvents = [];
    this.sectorCheckAccum = 0;
    this.keys.clear();

    this.buildProceduralWorld();

    // 5-Second Cinematic Flyby Sequence showcasing the selected Map & Hero before enabling player control!
    this.matchStage = 'flyby';
    this.flybyElapsed = 0;
    this.stageCountdown = 15.0;
    this.mouseFireDown = false;
    this.mouseAdsDown = false;
    this.mobileMoveX = 0;
    this.mobileMoveY = 0;
    this.mobileFire = false;
    this.mobileAds = false;
    this.gameDragLook = false;
    this.muzzleLight.intensity = 0;

    const mapDef = getMapDef(this.worldConfig.mapId);
    const heroDef = getHeroConfig(this.selectedHero);
    // Gather first 16 bots around the staging plaza so all heroes & bots warm up together before jumping
    for (let i = 0; i < Math.min(16, this.bots.length); i++) {
      const ang = (i / 16) * Math.PI * 2;
      const rad = 8 + (i % 3) * 4.5;
      const sx = mapDef.spawnX + Math.cos(ang) * rad;
      const sz = mapDef.spawnZ + Math.sin(ang) * rad;
      this.bots[i].x = sx;
      this.bots[i].z = sz;
      this.bots[i].y = this.sampleHeight(sx, sz);
      this.bots[i].patrolX = mapDef.spawnX + Math.cos(ang + 1.2) * 14;
      this.bots[i].patrolZ = mapDef.spawnZ + Math.sin(ang + 1.2) * 14;
      this.bots[i].airborne = false;
      this.bots[i].parachuteOpen = false;
    }

    this.mapWaypoint = null;
    this.autoSprintLocked = false;
    this.supplyDropCooldown = 0;
    if (this.waypointBeaconMesh) {
      this.worldGroup.remove(this.waypointBeaconMesh);
      disposeObject3D(this.waypointBeaconMesh);
      this.waypointBeaconMesh = null;
    }
    this.minimapBackdropKey = '';
    this.lobbyGroup.visible = false;
    this.worldGroup.visible = true;
    this.phase = 'playing';
    this.applyAtmosphere();
    // Snap camera immediately to the Act 1 aerial flyby start position (zero 1-frame snap from lobby!)
    this.evaluateFlybyCamera(0, true, 0.016);

    this.recordMatchEvent(
      'drop',
      `STAGING LOBBY: ${this.currentSector}`,
      `5s cinematic flyby & 15s pre-drop warm-up on ${mapDef.name} (${this.activeWeapons[0].name})`
    );
    this.callbacks.onToast(`CINEMATIC DEPLOY: ${mapDef.name} — ${heroDef.name}`);
    this.drawMinimap();
    this.emitHudSnapshot();

    this.callbacks.onCombatEvent(
      'match_start',
      this.currentSector,
      0,
      this.hp,
      this.getAliveCount()
    );
  }

  public skipIntroFlyby() {
    if (this.phase !== 'playing' || this.matchStage !== 'flyby') return;
    this.evaluateFlybyCamera(1, true, 0.016);
    this.finishIntroFlyby();
  }

  private finishIntroFlyby() {
    if (this.matchStage !== 'flyby') return;
    this.matchStage = 'staging';
    this.flybyElapsed = this.flybyDuration;
    this.stageCountdown = 15.0;
    this.keys.clear();
    this.mouseFireDown = false;
    this.mouseAdsDown = false;
    this.mobileMoveX = 0;
    this.mobileMoveY = 0;
    this.mobileFire = false;
    this.mobileAds = false;
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    audioFX.dispatchPing();
    this.callbacks.onToast('MATCHMAKING READY — STAGE STARTS IN 15s (ALL HEROES & BOTS JUMP!)');
    this.emitHudSnapshot();
  }

  public skipStagingCountdown() {
    if (this.phase !== 'playing' || this.matchStage !== 'staging') return;
    this.stageCountdown = 0;
    this.launchAirdropJump();
  }

  private launchAirdropJump() {
    if (this.matchStage !== 'staging') return;
    const mapDef = getMapDef(this.worldConfig.mapId);

    // If player boarded a vehicle during staging, exit it cleanly before the aerial jump
    if (this.activeVehicle) {
      this.toggleVehicle();
    }

    // Spawn 4-Engine Military Transport Plane flying overhead across the chosen district
    if (!this.transportPlaneMesh) {
      this.transportPlaneMesh = createTransportPlaneMesh();
      this.worldGroup.add(this.transportPlaneMesh);
    }
    this.planeProgress = 0;
    this.planeOriginX = mapDef.centerX - 180;
    this.planeOriginZ = mapDef.centerZ - 140;
    this.planeDirX = 0.78;
    this.planeDirZ = 0.62;
    this.transportPlaneMesh.visible = true;
    this.transportPlaneMesh.position.set(this.planeOriginX, 148, this.planeOriginZ);
    this.transportPlaneMesh.rotation.y = Math.atan2(this.planeDirX, this.planeDirZ);

    // Launch Player Hero into skydive above the chosen district!
    this.matchStage = 'skydive';
    this.stageCountdown = 0;
    this.playerX = mapDef.spawnX + (Math.random() - 0.5) * 24;
    this.playerZ = mapDef.spawnZ + (Math.random() - 0.5) * 24;
    const pGround = this.sampleHeight(this.playerX, this.playerZ);
    this.playerY = pGround + 112;
    this.playerVy = -18;
    this.onGround = false;
    this.stance = 'STAND';
    this.activeEmoteId = null;
    if (this.playerParachuteMesh) {
      this.playerParachuteMesh.visible = false;
    }

    // Launch ALL alive bots into the sky simultaneously to skydive & parachute across the map!
    const rng = mulberry32(Math.floor(performance.now()) & 0xfffffff);
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot.alive) continue;
      let bx = 0;
      let bz = 0;
      if (i < 14) {
        // Keep 14 bots dropping around the player's district so the sky looks epic with falling heroes & parachutes!
        const ang = (i / 14) * Math.PI * 2 + rng() * 0.35;
        const rad = 16 + rng() * 58;
        bx = mapDef.spawnX + Math.cos(ang) * rad;
        bz = mapDef.spawnZ + Math.sin(ang) * rad;
      } else {
        const dObj = GAME_MAPS[i % GAME_MAPS.length];
        const ang = rng() * Math.PI * 2;
        const rad = 18 + rng() * 105;
        bx = dObj.centerX + Math.cos(ang) * rad;
        bz = dObj.centerZ + Math.sin(ang) * rad;
      }
      const gY = this.sampleHeight(bx, bz);
      bot.x = bx;
      bot.z = bz;
      bot.dropTargetY = gY;
      bot.y = gY + 86 + rng() * 44;
      bot.airborne = true;
      bot.parachuteOpen = false;
      bot.patrolX = bx + (rng() - 0.5) * 80;
      bot.patrolZ = bz + (rng() - 0.5) * 80;
    }

    audioFX.dispatchPing();
    haptics.tacticalTap();
    this.recordMatchEvent(
      'drop',
      'AIRDROP JUMP LAUNCHED',
      `All heroes & ${this.bots.length} bots jumped from Transport Plane over ${mapDef.name}`
    );
    this.callbacks.onToast('STAGE STARTED — ALL HEROES & BOTS JUMPING! [SPACE] OPEN CHUTE');
    this.emitHudSnapshot();
  }

  public deployParachute() {
    if (this.phase !== 'playing' || this.matchStage !== 'skydive') return;
    this.matchStage = 'parachute';
    this.playerVy = Math.max(this.playerVy, -7.5);
    if (this.playerParachuteMesh) {
      this.playerParachuteMesh.visible = true;
    }
    audioFX.dispatchPing();
    haptics.tacticalTap();
    this.callbacks.onToast('PARACHUTE DEPLOYED — STEER TO LANDING ZONE');
    this.emitHudSnapshot();
  }

  public triggerLift() {
    if (this.phase !== 'playing' || this.playerEliminated || this.matchStage === 'flyby') return;
    if (this.matchStage === 'skydive') {
      this.deployParachute();
      return;
    }
    if (this.matchStage === 'parachute') return;

    if (this.activeVehicle) {
      if (this.playerSeatIndex !== 0) {
        this.callbacks.onToast('SWITCH TO DRIVER SEAT TO USE VEHICLE LIFT');
        return;
      }
      if (this.activeVehicle.cfg.mobility === 'air' || this.activeVehicle.cfg.mobility === 'magic_air') {
        this.activeVehicle.altitude = Math.min(72, this.activeVehicle.altitude + 11);
        audioFX.dispatchPing();
        haptics.tacticalTap();
        this.callbacks.onToast(`${this.activeVehicle.cfg.name} ALTITUDE BOOST (+11m)`);
      } else {
        this.triggerVehicleSpecial();
      }
      this.emitHudSnapshot();
      return;
    }

    if (this.liftCooldown > 0) {
      this.callbacks.onToast(`LIFT RECHARGING (${this.liftCooldown.toFixed(1)}s)`);
      return;
    }

    const boostPower = this.nearLiftPad ? 25.5 : 17.5;
    this.liftMaxCooldown = this.nearLiftPad ? 1.6 : 3.5;
    this.liftCooldown = this.liftMaxCooldown;
    this.activeEmoteId = null;
    this.stance = 'STAND';
    this.playerVy = boostPower;
    this.onGround = false;

    _v1.set(this.playerX, this.playerY + 0.35, this.playerZ);
    this.spawnImpactParticles(_v1, 0x38bdf8);
    audioFX.dispatchPing();
    haptics.tacticalTap();
    this.callbacks.onToast(this.nearLiftPad ? 'LIFT PAD SUPER-LAUNCH!' : 'TACTICAL JET-LIFT ACTIVATED!');
    this.emitHudSnapshot();
  }

  public pickupGroundItemById(id: number, targetSlot?: 0 | 1 | 2): boolean {
    if (this.phase !== 'playing' || this.activeVehicle) return false;
    const item = this.groundLoot.find((g) => g.id === id && !g.collected);
    if (!item) return false;
    const dist = Math.hypot(item.x - this.playerX, item.z - this.playerZ);
    if (dist > 8.5) {
      this.callbacks.onToast('MOVE CLOSER TO PICK UP ITEM');
      return false;
    }
    item.collected = true;
    item.mesh.visible = false;
    this.applyGroundLootPickup(item, targetSlot);
    return true;
  }

  public dropWeaponSlot(slotIdx: 0 | 1 | 2) {
    if (this.phase !== 'playing') return;
    const current = this.activeWeapons[slotIdx];
    if (!current || current.id === 'daranti') {
      this.callbacks.onToast('CANNOT DROP DEFAULT MELEE TOOL');
      return;
    }
    // Drop physical 3D gun back onto the map slightly in front of player
    const dropX = this.playerX - Math.sin(this.playerYaw) * 1.4;
    const dropZ = this.playerZ - Math.cos(this.playerYaw) * 1.4;
    this.spawnGroundLoot(dropX, dropZ, 'weapon', Math.random, current.id);

    const fallback = getWeaponById('daranti');
    this.activeWeapons[slotIdx] = fallback;
    this.weaponAmmo[slotIdx] = fallback.magSize;
    this.weaponReserve[slotIdx] = fallback.maxReserve;
    if (slotIdx === this.weaponIdx && this.playerMesh) {
      equipCharacterWeapon(this.playerMesh, fallback, this.selectedSkin);
    }
    audioFX.click();
    this.callbacks.onToast(`DROPPED ${current.name} ON GROUND`);
    this.emitHudSnapshot();
  }

  public swapWeaponSlots(a: 0 | 1 | 2, b: 0 | 1 | 2) {
    if (a === b) return;
    const tmpW = this.activeWeapons[a];
    this.activeWeapons[a] = this.activeWeapons[b];
    this.activeWeapons[b] = tmpW;
    const tmpAmmo = this.weaponAmmo[a];
    this.weaponAmmo[a] = this.weaponAmmo[b];
    this.weaponAmmo[b] = tmpAmmo;
    const tmpRes = this.weaponReserve[a];
    this.weaponReserve[a] = this.weaponReserve[b];
    this.weaponReserve[b] = tmpRes;

    if (this.playerMesh) {
      equipCharacterWeapon(this.playerMesh, this.activeWeapons[this.weaponIdx], this.selectedSkin);
    }
    audioFX.click();
    this.callbacks.onToast(`SWAPPED SLOT ${a + 1} ↔ SLOT ${b + 1}`);
    this.emitHudSnapshot();
  }

  public useBackpackItem(item: BackpackConsumable) {
    if (this.phase !== 'playing' || this.playerEliminated) return;
    if (item === 'medkit') {
      this.useMedkit();
      return;
    }
    if (item === 'bandage') {
      if (this.bandages <= 0 || this.hp >= this.maxHp) return;
      this.bandages--;
      this.hp = Math.min(this.maxHp, this.hp + 18);
      audioFX.dispatchPing();
      haptics.tacticalTap();
      this.callbacks.onToast('BANDAGE APPLIED (+18 HP)');
    } else if (item === 'energy') {
      if (this.energyDrinks <= 0 || this.ep >= this.maxEp) return;
      this.energyDrinks--;
      this.ep = Math.min(this.maxEp, this.ep + 40);
      audioFX.dispatchPing();
      haptics.tacticalTap();
      this.callbacks.onToast('ENERGY DRINK USED (+40 EP • PASSIVE HEAL)');
    } else if (item === 'armor_kit') {
      if (this.armorKits <= 0 || this.armorHp >= this.maxArmorHp) return;
      this.armorKits--;
      this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 50);
      audioFX.dispatchPing();
      haptics.tacticalTap();
      this.callbacks.onToast('ARMOR REPAIR KIT APPLIED (+50 ARMOR)');
    } else if (item === 'gloo') {
      this.deployGlooWall();
      return;
    }
    this.emitHudSnapshot();
  }

  public dropBackpackItem(item: 'medkit' | 'bandage' | 'energy' | 'gloo' | 'ammo') {
    if (this.phase !== 'playing') return;
    const dropX = this.playerX - Math.sin(this.playerYaw) * 1.3;
    const dropZ = this.playerZ - Math.cos(this.playerYaw) * 1.3;
    if (item === 'medkit' && this.medkits > 0) {
      this.medkits--;
      this.spawnGroundLoot(dropX, dropZ, 'medkit', Math.random);
      this.callbacks.onToast('DROPPED 1 MEDKIT');
    } else if (item === 'bandage' && this.bandages > 0) {
      this.bandages--;
      this.spawnGroundLoot(dropX, dropZ, 'medkit', Math.random);
      this.callbacks.onToast('DROPPED BANDAGE PACK');
    } else if (item === 'energy' && this.energyDrinks > 0) {
      this.energyDrinks--;
      this.spawnGroundLoot(dropX, dropZ, 'medkit', Math.random);
      this.callbacks.onToast('DROPPED ENERGY DRINK');
    } else if (item === 'gloo' && this.glooWallsCount > 0) {
      this.glooWallsCount--;
      this.spawnGroundLoot(dropX, dropZ, 'gloo', Math.random);
      this.callbacks.onToast('DROPPED GLOO WALL');
    } else if (item === 'ammo') {
      const slot = this.weaponIdx;
      if (!this.activeWeapons[slot].melee && this.weaponReserve[slot] >= 30) {
        this.weaponReserve[slot] -= 30;
        this.spawnGroundLoot(dropX, dropZ, 'ammo', Math.random);
        this.callbacks.onToast('DROPPED 30 AMMO');
      }
    }
    this.emitHudSnapshot();
  }

  private requestCanvasPointerLock() {
    if (this.pointerLocked || this.isSoftwareGl || this.pointerLockUnsupported) return;
    const dom = this.renderer.domElement;
    if (!dom || !dom.isConnected || document.visibilityState !== 'visible') return;
    if (typeof dom.requestPointerLock !== 'function') {
      this.pointerLockUnsupported = true;
      return;
    }
    try {
      const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          this.pointerLockUnsupported = true;
          this.pointerLocked = false;
        });
      }
    } catch {
      this.pointerLockUnsupported = true;
      this.pointerLocked = false;
    }
  }

  private exitCanvasPointerLock() {
    try {
      if (document.pointerLockElement === this.renderer.domElement && typeof document.exitPointerLock === 'function') {
        document.exitPointerLock();
      }
    } catch {
      // Ignore pointer lock exit errors in sandboxed iframes
    }
    this.pointerLocked = false;
  }

  public setPaused(paused: boolean) {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.phase = paused ? 'paused' : 'playing';
    this.keys.clear();
    this.mouseFireDown = false;
    this.mouseAdsDown = false;
    this.mobileAscend = false;
    this.mobileDescend = false;
    if (paused) {
      audioFX.stopVehicleEngine();
      this.exitCanvasPointerLock();
    }
  }

  public returnToLobby() {
    this.stopKillcamReplay();
    audioFX.stopVehicleEngine();
    this.exitCanvasPointerLock();
    this.keys.clear();
    this.mouseFireDown = false;
    this.mouseAdsDown = false;
    this.mobileAscend = false;
    this.mobileDescend = false;
    this.mobileHandbrake = false;
    this.activeEmoteId = null;
    this.scopeZoom = 1;
    this.playerSeatIndex = 0;
    this.autoSprintLocked = false;
    this.mapWaypoint = null;
    this.supplyDropCooldown = 0;
    this.muzzleLight.intensity = 0;
    this.phase = 'lobby';
    this.weatherOverride = 'biome';
    this.weatherCycleState = 'clear';
    this.worldGroup.visible = false;
    this.lobbyGroup.visible = true;
    this.rebuildLobbyLoadout();
    this.applyAtmosphere();
  }

  public applyNarrativeMutation(effectType: NarrativeEffectType) {
    audioFX.dispatchPing();
    if (effectType === 'weather_storm') {
      this.weatherOverride = 'storm';
      this.weatherCycleState = 'rain';
      this.applyAtmosphere();
      this.callbacks.onToast('WORLD MUTATION: MONSOON RAIN & WET ROADS');
    } else if (effectType === 'weather_clear') {
      this.weatherOverride = 'clear';
      this.weatherCycleState = 'clear';
      this.applyAtmosphere();
      this.callbacks.onToast('WORLD MUTATION: GOLDEN CLEAR SKIES RESTORED');
    } else if (effectType === 'supply_drop') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        const dropX = this.playerX - Math.sin(this.playerYaw) * 14;
        const dropZ = this.playerZ - Math.cos(this.playerYaw) * 14;
        this.spawnSupplyCrate(dropX, dropZ, true);
        this.callbacks.onToast('WORLD MUTATION: TACTICAL AIRDROP INCOMING AHEAD');
      } else {
        this.medkits += 2;
        this.callbacks.onToast('SUPPLY CACHE STAGED FOR NEXT DROP');
      }
    } else if (effectType === 'zone_stabilize') {
      this.zonePausedTimer = 35;
      this.zoneRadius = Math.min(600, this.zoneRadius + 32);
      if (this.zoneRingMesh) {
        this.zoneRingMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);
      }
      this.callbacks.onToast('WORLD MUTATION: SAFE ZONE STABILIZED (+32m / 35s HOLD)');
    } else if (effectType === 'morale_heal') {
      this.hp = Math.min(this.maxHp, this.hp + 40);
      this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 35);
      this.medkits += 1;
      this.glooWallsCount += 2;
      this.callbacks.onToast('WORLD MUTATION: FIELD STIM +40 HP, +35 ARMOR, +2 GLOO');
    }
    this.emitHudSnapshot();
  }

  // Mobile / HUD direct action methods
  public setMobileMove(x: number, y: number) {
    if (this.matchStage === 'flyby') {
      this.mobileMoveX = 0;
      this.mobileMoveY = 0;
      return;
    }
    this.mobileMoveX = x;
    this.mobileMoveY = y;
  }

  public setMobileFire(down: boolean) {
    if (this.matchStage === 'flyby') {
      this.mobileFire = false;
      return;
    }
    this.mobileFire = down;
    if (down && this.phase === 'playing') this.tryFireWeapon();
  }

  public toggleAds() {
    if (this.phase !== 'playing') return;
    if (this.activeVehicle && this.playerSeatIndex === 0) return;
    if (this.activeWeapons[this.weaponIdx].melee) return;
    this.mobileAds = !this.mobileAds;
    this.emitHudSnapshot();
  }

  public setScopeZoom(zoom: ScopeZoom) {
    if (this.activeWeapons[this.weaponIdx].melee) return;
    this.scopeZoom = zoom;
    if (zoom > 1 && this.phase === 'playing' && (!this.activeVehicle || this.playerSeatIndex > 0)) {
      this.mobileAds = true;
    }
    audioFX.click();
    this.callbacks.onToast(`OPTIC SCOPE: ${zoom}x${zoom === 8 ? ' SNIPER' : zoom === 4 ? ' ACOG' : zoom === 2 ? ' HOLO' : ' IRON'}`);
    this.emitHudSnapshot();
  }

  public cycleScopeZoom() {
    if (this.activeWeapons[this.weaponIdx].melee) return;
    const order: ScopeZoom[] = [1, 2, 4, 8];
    const next = order[(order.indexOf(this.scopeZoom) + 1) % order.length];
    this.setScopeZoom(next);
  }

  public cycleVehicleCameraMode() {
    if (!this.activeVehicle) return;
    const order: VehicleCamMode[] = ['chase', 'orbit', 'hood'];
    const next = order[(order.indexOf(this.vehicleCamMode) + 1) % order.length];
    this.vehicleCamMode = next;
    this.vehicleCamYawOffset = 0;
    this.vehicleCamPitch = next === 'hood' ? 0.04 : 0.16;
    audioFX.click();
    const label = next === 'chase' ? 'CHASE CAM' : next === 'orbit' ? 'FREE 360° ORBIT' : 'CAB / HOOD VIEW';
    this.callbacks.onToast(`VEHICLE CAMERA: ${label}`);
    this.emitHudSnapshot();
  }

  public triggerVehicleHorn() {
    if (!this.activeVehicle) return;
    audioFX.playVehicleHorn(this.activeVehicle.id);
    haptics.tacticalTap();
  }

  private getVehicleSeatLocalPos(v: VehicleEntity, seatIndex: number): { x: number; y: number; z: number; scale: number } {
    const vRig = v.mesh.userData as VehicleRigData | undefined;
    const base = vRig?.driverSeat ?? { x: 0, y: 0.72, z: 0.05, scale: 0.9 };
    const sc = base.scale ?? 0.9;
    if (seatIndex === 0) return { x: base.x, y: base.y, z: base.z, scale: sc };

    // Tandem 2-seat vehicles (bike, magic broom, magic carpet)
    if (v.maxSeats === 2) {
      return { x: base.x, y: base.y + 0.04, z: base.z - 0.82, scale: sc };
    }

    // Long cabin vehicles (train, bus)
    if (v.id === 'train' || v.id === 'bus') {
      const zStep = v.id === 'train' ? 2.1 : 1.35;
      const side = seatIndex % 2 === 1 ? 0.58 : -0.58;
      return { x: side, y: base.y, z: base.z - seatIndex * zStep, scale: sc };
    }

    // Standard 4-seat vehicles (car, suv, police, ambulance, helicopter, airplane, boat, truck, auto, tractor, harvester)
    if (seatIndex === 1) {
      return { x: base.x !== 0 ? -base.x : 0.58, y: base.y, z: base.z, scale: sc };
    }
    if (seatIndex === 2) {
      return { x: -0.56, y: base.y + 0.02, z: base.z - 1.05, scale: sc };
    }
    return { x: 0.56, y: base.y + 0.02, z: base.z - 1.05, scale: sc };
  }

  private positionOccupantInSeat(v: VehicleEntity, mesh: THREE.Group, seatIndex: number, isDriver: boolean) {
    const seat = this.getVehicleSeatLocalPos(v, seatIndex);
    v.mesh.add(mesh);
    mesh.visible = true;
    mesh.position.set(seat.x, seat.y, seat.z);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.set(seat.scale, seat.scale, seat.scale);
    setCharacterWeaponStowed(mesh, isDriver);
  }

  public switchVehicleSeat(targetIndex?: number) {
    if (this.phase !== 'playing' || !this.activeVehicle || this.playerEliminated) return;
    const v = this.activeVehicle;
    let nextIdx = targetIndex;
    if (nextIdx === undefined) {
      nextIdx = (this.playerSeatIndex + 1) % v.maxSeats;
    }
    if (nextIdx < 0 || nextIdx >= v.maxSeats || nextIdx === this.playerSeatIndex) return;

    const currentSlot = v.seats[this.playerSeatIndex];
    const targetSlot = v.seats[nextIdx];

    // Swap with squadmate if target seat is occupied by a squadmate!
    if (targetSlot.occupant === 'squad' && targetSlot.mesh) {
      currentSlot.occupant = 'squad';
      currentSlot.name = targetSlot.name;
      currentSlot.mesh = targetSlot.mesh;
      currentSlot.heroId = targetSlot.heroId;
      this.positionOccupantInSeat(v, targetSlot.mesh, this.playerSeatIndex, this.playerSeatIndex === 0);
    } else {
      currentSlot.occupant = null;
      currentSlot.name = null;
      currentSlot.mesh = undefined;
      currentSlot.heroId = undefined;
    }

    targetSlot.occupant = 'player';
    targetSlot.name = 'YOU';
    targetSlot.mesh = undefined;
    this.playerSeatIndex = nextIdx;

    if (this.playerMesh) {
      this.positionOccupantInSeat(v, this.playerMesh, nextIdx, nextIdx === 0);
    }
    if (nextIdx === 0) {
      this.mobileAds = false;
      this.mouseAdsDown = false;
    }
    audioFX.click();
    haptics.tacticalTap();
    this.callbacks.onToast(
      nextIdx === 0
        ? `SEAT 1 (DRIVER) — YOU HAVE FULL VEHICLE CONTROL`
        : `SEAT ${nextIdx + 1} (PASSENGER) — AIM & SHOOT (ONLY DRIVER DRIVES)`
    );
    this.emitHudSnapshot();
  }

  public boardSquadInVehicle() {
    if (this.phase !== 'playing' || !this.activeVehicle || this.playerEliminated) return;
    const v = this.activeVehicle;
    const squadRoster: Array<{ name: string; heroId: HeroId }> = [
      { name: 'VIKRAM', heroId: 'royal_dj' },
      { name: 'ARJUN', heroId: 'blue_phantom' },
      { name: 'KAVYA', heroId: 'vanguard_recon' },
    ];
    let added = 0;
    for (let s = 0; s < v.maxSeats; s++) {
      if (v.seats[s].occupant !== null) continue;
      const mate = squadRoster.find((r) => !v.seats.some((sl) => sl.name === r.name));
      if (!mate) break;
      const mateMesh = createCharacterModel(mate.heroId, {
        weaponDef: ARSENAL_WEAPONS[(s * 5 + 2) % ARSENAL_WEAPONS.length],
        weaponSkin: 'cyber_neon',
      });
      v.seats[s] = {
        occupant: 'squad',
        name: mate.name,
        mesh: mateMesh,
        heroId: mate.heroId,
      };
      this.positionOccupantInSeat(v, mateMesh, s, s === 0);
      added++;
    }
    audioFX.dispatchPing();
    haptics.tacticalTap();
    if (added > 0) {
      const driverName = v.seats[0].occupant === 'squad' ? `${v.seats[0].name} IS DRIVING` : 'ALL SEATS READY';
      this.callbacks.onToast(`+${added} SQUAD BOARDED ${v.cfg.name} (${driverName})`);
    } else {
      this.callbacks.onToast(`ALL ${v.maxSeats} SEATS FULL IN ${v.cfg.name}`);
    }
    this.emitHudSnapshot();
  }

  public setMobileHandbrake(active: boolean) {
    this.mobileHandbrake = active;
  }

  public triggerJumpOrSpecial() {
    if (this.phase !== 'playing' || this.matchStage === 'flyby') return;
    if (this.activeVehicle) {
      if (this.playerSeatIndex !== 0) {
        this.callbacks.onToast('ONLY DRIVER (SEAT 1) CAN USE VEHICLE CONTROLS');
        return;
      }
      const mob = this.activeVehicle.cfg.mobility;
      if (mob === 'land' && Math.abs(this.activeVehicle.speed) > 9.5) {
        this.handbrakePulseTimer = 0.85;
      }
      this.triggerVehicleSpecial();
    } else if (this.onGround) {
      this.activeEmoteId = null;
      this.stance = 'STAND';
      this.playerVy = 8.4;
      this.onGround = false;
    }
  }

  public switchWeapon(idx: number) {
    if (idx < 0 || idx >= this.activeWeapons.length) return;
    this.weaponIdx = idx;
    this.reloadTimer = 0;
    const w = this.activeWeapons[idx];
    if (w.melee) {
      this.mobileAds = false;
      this.mouseAdsDown = false;
      this.scopeZoom = 1;
    } else if (w.category === 'SNIPER' && this.scopeZoom < 4) {
      this.scopeZoom = 8;
    }
    if (this.playerMesh) {
      equipCharacterWeapon(this.playerMesh, w, this.selectedSkin);
      if (this.activeVehicle && this.playerSeatIndex === 0) {
        setCharacterWeaponStowed(this.playerMesh, true);
      }
    }
    if (this.lobbyHeroMesh) {
      equipCharacterWeapon(this.lobbyHeroMesh, w, this.selectedSkin);
    }
    audioFX.click();
    this.emitHudSnapshot();
  }

  public triggerReload() {
    if (this.phase !== 'playing' || this.reloadTimer > 0) return;
    if (this.activeVehicle && this.playerSeatIndex === 0) return;
    const w = this.activeWeapons[this.weaponIdx];
    if (w.melee) return;
    if (this.weaponAmmo[this.weaponIdx] >= w.magSize || this.weaponReserve[this.weaponIdx] <= 0) return;
    const speedMult = this.selectedHero === 'crimson_ember' ? 0.88 : 1.0;
    this.reloadTimer = w.reloadTime * speedMult;
    audioFX.reload();
    haptics.tacticalTap();
  }

  public useMedkit() {
    if (this.phase !== 'playing' || this.matchStage === 'flyby' || this.medkits <= 0 || this.hp >= this.maxHp) return;
    this.medkits--;
    this.hp = Math.min(this.maxHp, this.hp + 45);
    audioFX.dispatchPing();
    haptics.tacticalTap();
    this.callbacks.onToast('MEDKIT APPLIED (+45 HP)');
    this.emitHudSnapshot();
  }

  public toggleVehicle() {
    if (this.phase !== 'playing' || this.playerEliminated || this.matchStage === 'flyby') return;
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      audioFX.stopVehicleEngine();
      // Remove player from seat slot
      if (v.seats[this.playerSeatIndex]?.occupant === 'player') {
        v.seats[this.playerSeatIndex] = { occupant: null, name: null };
      }
      this.activeVehicle = null;
      this.playerSeatIndex = 0;
      this.mobileAscend = false;
      this.mobileDescend = false;
      this.mobileAds = false;
      this.mouseAdsDown = false;

      // Smoothly set aircraft down if hovering low, or drop safely on ground below
      const groundAtExit = this.sampleHeight(v.x, v.z);
      if (v.cfg.mobility === 'air' || v.cfg.mobility === 'magic_air') {
        v.altitude = Math.max(0, v.altitude);
        if (v.altitude < 4) {
          v.altitude = 0;
          v.y = groundAtExit;
          v.mesh.position.y = v.y + 0.05;
        }
      }

      const exitX = v.x + Math.cos(v.yaw) * 3.4;
      const exitZ = v.z - Math.sin(v.yaw) * 3.4;
      const clamped = this.resolveBuildingCollision(exitX, exitZ, 0.6);
      this.playerX = clamped.x;
      this.playerZ = clamped.z;
      this.playerY = this.sampleHeight(this.playerX, this.playerZ) + (v.altitude > 4 ? Math.min(8, v.altitude * 0.25) : 0);
      this.playerVy = 0;
      this.playerYaw = v.yaw + Math.PI;
      if (this.playerMesh) {
        this.worldGroup.add(this.playerMesh);
        this.playerMesh.visible = true;
        this.playerMesh.scale.set(1, 1, 1);
        this.playerMesh.position.set(this.playerX, this.playerY, this.playerZ);
        this.playerMesh.rotation.set(0, this.playerYaw + Math.PI, 0);
        setCharacterWeaponStowed(this.playerMesh, false);
        const rig = this.playerMesh.userData as CharacterRigData;
        if (rig) {
          rig.bodyGroup.position.set(0, 0, 0);
          rig.bodyGroup.rotation.set(0, 0, 0);
          rig.torsoGroup.rotation.set(0, 0, 0);
          rig.headGroup.rotation.set(0, 0, 0);
          rig.leftKnee.rotation.set(0, 0, 0);
          rig.rightKnee.rotation.set(0, 0, 0);
        }
      }
      audioFX.click();
      haptics.tacticalTap();
      this.callbacks.onToast(`EXITED ${v.cfg.name}`);
      this.emitHudSnapshot();
      return;
    }

    const nearest = this.findNearestVehicle(8.2);
    if (nearest) {
      this.activeVehicle = nearest;
      this.activeEmoteId = null;
      this.mobileAds = false;
      this.mouseAdsDown = false;
      this.stance = 'STAND';
      this.vehicleCamMode = this.settings.defaultVehicleCam;
      this.vehicleCamYawOffset = 0;
      this.vehicleCamPitch = this.vehicleCamMode === 'hood' ? 0.04 : 0.16;

      // Board first free seat (Driver Seat 0 preferred unless already taken by squadmate)
      let assignedSeat = nearest.seats.findIndex((s) => s.occupant === null);
      if (assignedSeat === -1) assignedSeat = 0;
      if (nearest.seats[assignedSeat]?.mesh) {
        nearest.mesh.remove(nearest.seats[assignedSeat].mesh!);
        disposeObject3D(nearest.seats[assignedSeat].mesh!);
      }
      nearest.seats[assignedSeat] = { occupant: 'player', name: 'YOU' };
      this.playerSeatIndex = assignedSeat;
      this.recordMatchEvent(
        'vehicle',
        `BOARDED ${nearest.cfg.name}`,
        `Mounted ${nearest.cfg.mobility.toUpperCase()} vehicle in ${this.currentSector}`,
        nearest.x,
        nearest.z
      );

      if (this.playerMesh) {
        this.positionOccupantInSeat(nearest, this.playerMesh, assignedSeat, assignedSeat === 0);
      }
      audioFX.click();
      audioFX.playVehicleHorn(nearest.id);
      haptics.tacticalTap();
      const mobHint =
        nearest.id === 'train'
          ? 'ON RAILWAY TRACKS • [X] WHISTLE • [C] SWITCH SEAT'
          : nearest.cfg.mobility === 'air' || nearest.cfg.mobility === 'magic_air'
            ? 'HOLD SPACE / UP TO FLY • [V] CAM'
            : nearest.cfg.mobility === 'water'
              ? 'SAIL NADI & SAMUNDAR • [V] CAM'
              : '[V] CAM VIEW • [C] SWITCH SEAT • [J] BOARD SQUAD';
      this.callbacks.onToast(`BOARDED ${nearest.cfg.name} — ${mobHint}`);
      this.emitHudSnapshot();
    }
  }

  public cycleStance(target: 'CROUCH' | 'PRONE') {
    if (this.phase !== 'playing' || this.activeVehicle) return;
    this.activeEmoteId = null;
    this.stance = this.stance === target ? 'STAND' : target;
    this.emitHudSnapshot();
  }

  public getCurrentSector(): string {
    return this.currentSector;
  }

  public getAliveCount(): number {
    let n = this.hp > 0 ? 1 : 0;
    for (let i = 0; i < this.bots.length; i++) {
      if (this.bots[i].alive) n++;
    }
    return n;
  }

  // ==================== INPUT HANDLERS ====================
  private isTypingInInput(e: KeyboardEvent): boolean {
    const tag = (e.target as HTMLElement | null)?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.isTypingInInput(e)) return;
    const code = e.code;

    if (code === 'Escape' && (this.phase === 'playing' || this.phase === 'paused')) {
      e.preventDefault();
      this.callbacks.onPauseToggle();
      return;
    }
    if (this.phase !== 'playing') return;

    if (this.matchStage === 'flyby') {
      if (code === 'Space' || code === 'Enter') {
        e.preventDefault();
        this.skipIntroFlyby();
      }
      return;
    }

    this.keys.add(code);
    if (code === 'Digit1') this.switchWeapon(0);
    else if (code === 'Digit2') this.switchWeapon(1);
    else if (code === 'Digit3') this.switchWeapon(2);
    else if (code === 'KeyR') this.triggerReload();
    else if (code === 'KeyH') this.useMedkit();
    else if (code === 'KeyG') this.deployGlooWall();
    else if (code === 'KeyL') this.triggerLift();
    else if (code === 'KeyQ') {
      if (!this.activeVehicle || this.playerSeatIndex > 0) {
        this.cycleScopeZoom();
      }
    } else if (code === 'KeyV' && this.activeVehicle) {
      this.cycleVehicleCameraMode();
    } else if (code === 'KeyJ' && this.activeVehicle) {
      this.boardSquadInVehicle();
    } else if (code === 'KeyX' && this.activeVehicle) {
      this.triggerVehicleHorn();
    } else if (code === 'KeyB') {
      const em = this.wardrobe.equippedEmotes[0] || 'booyah_dance';
      this.triggerEmote(em);
    } else if (code === 'KeyF') this.toggleVehicle();
    else if (code === 'KeyE') {
      if (!this.interactNearbyLoot()) {
        this.toggleVehicle();
      }
    } else if (code === 'KeyC') {
      if (this.activeVehicle) this.switchVehicleSeat();
      else this.cycleStance('CROUCH');
    } else if (code === 'KeyZ') this.cycleStance('PRONE');
    else if (code === 'Space') {
      e.preventDefault();
      if (this.matchStage === 'skydive') {
        this.deployParachute();
        return;
      }
      if (
        this.activeVehicle &&
        this.playerSeatIndex === 0 &&
        (this.activeVehicle.cfg.mobility === 'air' || this.activeVehicle.cfg.mobility === 'magic_air')
      ) {
        // Space acts as smooth climb throttle while flying in Driver seat
        return;
      }
      this.triggerJumpOrSpecial();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private handleWindowBlur() {
    this.keys.clear();
    this.mouseFireDown = false;
    this.mouseAdsDown = false;
    this.mobileAscend = false;
    this.mobileDescend = false;
    this.lobbyDragActive = false;
    this.gameDragLook = false;
  }

  private handleMouseDown(e: MouseEvent) {
    if (this.phase === 'lobby') {
      this.lobbyDragActive = true;
      this.lastDragX = e.clientX;
      return;
    }
    if (this.phase !== 'playing' || this.matchStage === 'flyby') return;

    if (e.button === 0) {
      this.requestCanvasPointerLock();
      this.mouseFireDown = true;
      this.gameDragLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      if (!this.activeVehicle || this.playerSeatIndex > 0) {
        this.tryFireWeapon();
      }
    } else if (e.button === 2) {
      if ((!this.activeVehicle || this.playerSeatIndex > 0) && !this.activeWeapons[this.weaponIdx].melee) {
        this.mouseAdsDown = true;
      }
    }
  }

  private handleMouseUp(e: MouseEvent) {
    this.lobbyDragActive = false;
    this.gameDragLook = false;
    if (e.button === 0) this.mouseFireDown = false;
    if (e.button === 2) this.mouseAdsDown = false;
  }

  private getScopeSensitivityScale(): number {
    if (!this.isAdsActive()) return 1;
    if (this.scopeZoom === 8) return 0.24;
    if (this.scopeZoom === 4) return 0.42;
    if (this.scopeZoom === 2) return 0.66;
    return 0.85;
  }

  private handleMouseMove(e: MouseEvent) {
    if (this.phase === 'lobby' && this.lobbyDragActive) {
      const dx = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.lobbyHeroYaw += dx * 0.01;
      return;
    }
    if (this.phase !== 'playing' || this.matchStage === 'flyby') return;

    const ySign = this.settings.invertY ? -1 : 1;
    let dx = 0;
    let dy = 0;
    if (this.pointerLocked) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (this.gameDragLook) {
      dx = (e.clientX - this.lastDragX) * 1.4;
      dy = (e.clientY - this.lastDragY) * 1.4;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    } else {
      return;
    }

    // Vehicle free camera look (Driver or non-ADS passenger)
    if (this.activeVehicle && !(this.playerSeatIndex > 0 && this.isAdsActive())) {
      const vSens = 0.0032 * this.settings.vehicleCamSensitivity;
      this.vehicleCamYawOffset -= dx * vSens;
      this.vehicleCamPitch = Math.max(-0.28, Math.min(0.68, this.vehicleCamPitch + dy * vSens * ySign));
      this.vehicleCamManualTimer = 2.6;
      if (this.playerSeatIndex > 0) {
        this.playerYaw = this.activeVehicle.yaw + Math.PI + this.vehicleCamYawOffset;
        this.playerPitch = this.vehicleCamPitch;
      }
      return;
    }

    const baseSens = this.isAdsActive()
      ? 0.0022 * this.settings.adsSensitivity * this.getScopeSensitivityScale()
      : 0.0026 * this.settings.lookSensitivity;
    this.playerYaw -= dx * baseSens;
    this.playerPitch = Math.max(-0.58, Math.min(0.68, this.playerPitch + dy * baseSens * ySign));
  }

  private handleTouchStart(e: TouchEvent) {
    if (this.aimTouchId !== null || e.changedTouches.length === 0) return;
    const t = e.changedTouches[0];
    this.aimTouchId = t.identifier;
    this.lastDragX = t.clientX;
    this.lastDragY = t.clientY;
    if (this.phase === 'lobby') {
      this.lobbyDragActive = true;
    } else if (this.phase === 'playing' && this.matchStage !== 'flyby') {
      this.gameDragLook = true;
    }
  }

  private handleTouchMove(e: TouchEvent) {
    if (this.aimTouchId === null) return;
    let t: Touch | null = null;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.aimTouchId) {
        t = e.changedTouches[i];
        break;
      }
    }
    if (!t) return;
    const dx = t.clientX - this.lastDragX;
    const dy = t.clientY - this.lastDragY;
    this.lastDragX = t.clientX;
    this.lastDragY = t.clientY;
    if (this.phase === 'lobby' && this.lobbyDragActive) {
      this.lobbyHeroYaw += dx * 0.012;
    } else if (this.phase === 'playing' && this.gameDragLook && this.matchStage !== 'flyby') {
      const ySign = this.settings.invertY ? -1 : 1;
      if (this.activeVehicle && !(this.playerSeatIndex > 0 && this.isAdsActive())) {
        const vSens = 0.0056 * this.settings.vehicleCamSensitivity;
        this.vehicleCamYawOffset -= dx * vSens;
        this.vehicleCamPitch = Math.max(-0.28, Math.min(0.68, this.vehicleCamPitch + dy * vSens * 0.85 * ySign));
        this.vehicleCamManualTimer = 2.6;
        if (this.playerSeatIndex > 0) {
          this.playerYaw = this.activeVehicle.yaw + Math.PI + this.vehicleCamYawOffset;
          this.playerPitch = this.vehicleCamPitch;
        }
        return;
      }
      const sensMult = this.isAdsActive()
        ? this.settings.adsSensitivity * this.getScopeSensitivityScale()
        : this.settings.lookSensitivity;
      this.playerYaw -= dx * 0.0052 * sensMult;
      this.playerPitch = Math.max(-0.58, Math.min(0.68, this.playerPitch + dy * 0.0044 * sensMult * ySign));
    }
  }

  private handleTouchEnd(e: TouchEvent) {
    if (this.aimTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.aimTouchId) {
        this.aimTouchId = null;
        this.lobbyDragActive = false;
        this.gameDragLook = false;
        break;
      }
    }
  }

  private isAdsActive(): boolean {
    const canAim = !this.activeVehicle || this.playerSeatIndex > 0;
    return (this.mouseAdsDown || this.mobileAds) && canAim && !this.activeWeapons[this.weaponIdx].melee;
  }

  // ==================== COMBAT, FARMING MELEE & LOOT ====================
  private spawnPooledBotRagdoll(bot: BotEntity, cause: RagdollCause, impX: number, impY: number, impZ: number) {
    // Only spawn 3D ragdoll if close enough to be witnessed
    if (Math.hypot(bot.x - this.playerX, bot.z - this.playerZ) > 125) return;
    const rdMesh = createCharacterModel(bot.heroId, {
      weaponDef: bot.weaponDef,
      weaponSkin: 'matte',
    });
    rdMesh.position.set(bot.x, bot.y, bot.z);
    rdMesh.rotation.y = bot.yaw;
    this.worldGroup.add(rdMesh);
    this.spawnCharacterRagdoll(rdMesh, cause, impX, impY, impZ, false);
  }

  private dropBotDeathLoot(bot: BotEntity) {
    const rng = mulberry32(bot.id * 9301 + Math.floor(this.elapsedTime * 100));
    const kinds: GroundLootKind[] = ['ammo', 'medkit', 'gloo', 'armor', 'weapon'];
    const k1 = kinds[Math.floor(rng() * kinds.length)];
    this.spawnGroundLoot(bot.x + (rng() - 0.5) * 1.4, bot.z + (rng() - 0.5) * 1.4, k1, rng);
    if (rng() > 0.45) {
      this.spawnGroundLoot(bot.x + (rng() - 0.5) * 1.8, bot.z + (rng() - 0.5) * 1.8, 'gloo', rng);
    }
  }

  private tryFireWeapon() {
    if (
      this.phase !== 'playing' ||
      this.playerEliminated ||
      this.matchStage === 'flyby' ||
      this.matchStage === 'skydive' ||
      this.matchStage === 'parachute' ||
      (this.activeVehicle && this.playerSeatIndex === 0) ||
      this.fireCooldown > 0 ||
      this.reloadTimer > 0
    ) {
      return;
    }

    this.activeEmoteId = null;
    const w = this.activeWeapons[this.weaponIdx];

    // Farming Tools & Melee Slash (Daranti, Kudal, Fawda, Pitchfork, Scythe, Machete)
    if (w.melee) {
      this.fireCooldown = w.fireRate;
      this.meleeSwingTimer = 0.28;
      this.cameraShake = Math.min(0.18, this.cameraShake + 0.06);
      audioFX.hit();
      haptics.weaponFire(2);

      // 1. Harvest nearby Khet crops within 6.5m!
      let harvestedNow = 0;
      for (let i = 0; i < this.crops.length; i++) {
        const crop = this.crops[i];
        if (crop.harvested) continue;
        if (Math.hypot(crop.x - this.playerX, crop.z - this.playerZ) < 6.5) {
          crop.harvested = true;
          crop.regrowTimer = 38;
          crop.mesh.visible = false;
          harvestedNow++;
          _v1.set(crop.x, crop.y + 0.6, crop.z);
          this.spawnImpactParticles(_v1, 0xfacc15);
        }
      }
      if (harvestedNow > 0) {
        this.callbacks.onMissionProgress?.('crops_harvested', harvestedNow);
        this.callbacks.onToast(`HARVESTED ${harvestedNow} KHET CROP${harvestedNow > 1 ? 'S' : ''} (+GOLD BONUS)`);
        audioFX.dispatchPing();
      }

      // 2. Melee cleave against bots in front arc
      const fwdX = -Math.sin(this.playerYaw);
      const fwdZ = -Math.cos(this.playerYaw);
      const reach = w.range + 2.4;
      for (let i = 0; i < this.bots.length; i++) {
        const bot = this.bots[i];
        if (!bot.alive) continue;
        const dx = bot.x - this.playerX;
        const dz = bot.z - this.playerZ;
        const dist = Math.hypot(dx, dz);
        if (dist <= reach) {
          const dot = (dx * fwdX + dz * fwdZ) / (dist || 1);
          if (dot > 0.25 || dist < 2.0) {
            const dmg = w.damage;
            const appliedDmg = Math.min(Math.max(0, bot.hp), dmg);
            this.matchDamageDealt += appliedDmg;
            bot.hp -= dmg;
            this.hitmarkerTimer = 0.16;
            this.hitmarkerKind = 'hit';
            _v2.set(bot.x, bot.y + 1.15, bot.z);
            this.spawnImpactParticles(_v2, 0xfbbf24);
            _screenProj.copy(_v2).project(this.camera);
            if (_screenProj.z < 1) {
              this.callbacks.onDamagePopup({
                id: this.popupSeq++,
                amount: dmg,
                headshot: false,
                screenX: (_screenProj.x * 0.5 + 0.5) * this.container.clientWidth,
                screenY: (-_screenProj.y * 0.5 + 0.5) * this.container.clientHeight,
              });
            }
            if (bot.hp <= 0) {
              this.eliminateBotByPlayer(bot, w.name, false, 'shotgun', fwdX * 8, 2.2, fwdZ * 8);
              return;
            }
          }
        }
      }
      return;
    }

    if (this.weaponAmmo[this.weaponIdx] <= 0) {
      this.triggerReload();
      return;
    }

    this.weaponAmmo[this.weaponIdx]--;
    this.fireCooldown = w.fireRate;
    this.muzzleFlashTimer = 0.055;
    this.recoilOffset = Math.min(0.14, this.recoilOffset + w.recoil);
    this.cameraShake = Math.min(0.28, this.cameraShake + w.recoil * 1.8);
    const sfxIdx = w.category === 'SNIPER' ? 1 : w.category === 'SHOTGUN' || w.category === 'SPECIAL' ? 2 : 0;
    audioFX.gunshot(sfxIdx);
    haptics.weaponFire(sfxIdx);

    const rig = this.playerMesh?.userData as CharacterRigData | undefined;
    const wRig = rig?.weaponGroup?.userData as { muzzleTip?: THREE.Object3D } | undefined;
    if (wRig?.muzzleTip) {
      wRig.muzzleTip.getWorldPosition(_rayOrigin);
    } else {
      _rayOrigin.set(this.playerX, this.playerY + 1.4, this.playerZ);
    }

    const scopeAccuracy = this.isAdsActive()
      ? this.scopeZoom === 8
        ? 0.08
        : this.scopeZoom === 4
          ? 0.16
          : this.scopeZoom === 2
            ? 0.24
            : 0.34
      : 1.0;
    const pellets = w.pellets;

    for (let p = 0; p < pellets; p++) {
      _raycaster.setFromCamera(_ndcCenter, this.camera);
      _rayDir.copy(_raycaster.ray.direction);
      _rayDir.x += (Math.random() - 0.5) * w.spread * scopeAccuracy;
      _rayDir.y += (Math.random() - 0.5) * w.spread * scopeAccuracy;
      _rayDir.z += (Math.random() - 0.5) * w.spread * scopeAccuracy;
      _rayDir.normalize();

      // Gentle tactical aim-assist cone when enabled in Settings
      if (this.settings.aimAssist && pellets === 1) {
        let bestDot = this.isAdsActive() ? 0.9965 : 0.994;
        let assistVecX = 0;
        let assistVecY = 0;
        let assistVecZ = 0;
        let foundAssist = false;
        const originA = _raycaster.ray.origin;
        for (let i = 0; i < this.bots.length; i++) {
          const b = this.bots[i];
          if (!b.alive) continue;
          _v3.set(b.x, b.y + 1.28, b.z).sub(originA);
          const distA = _v3.length();
          if (distA < 2 || distA > w.range) continue;
          _v3.divideScalar(distA);
          const dotA = _v3.dot(_rayDir);
          if (dotA > bestDot) {
            bestDot = dotA;
            assistVecX = _v3.x;
            assistVecY = _v3.y;
            assistVecZ = _v3.z;
            foundAssist = true;
          }
        }
        if (foundAssist) {
          _rayDir.set(
            _rayDir.x * 0.55 + assistVecX * 0.45,
            _rayDir.y * 0.55 + assistVecY * 0.45,
            _rayDir.z * 0.55 + assistVecZ * 0.45
          ).normalize();
        }
      }

      const origin = _raycaster.ray.origin;
      let hitDist = w.range;
      let hitBot: BotEntity | null = null;
      let hitGloo: GlooWallEntity | null = null;
      let hitVehicle: VehicleEntity | null = null;
      let vehicleHitZone: 'vehicle_armor' | 'vehicle_chassis' = 'vehicle_chassis';
      let isHeadshot = false;

      // Check Gloo Wall cover intersections first
      for (let g = 0; g < this.glooWallsList.length; g++) {
        const gw = this.glooWallsList[g];
        _v1.set(gw.x, this.sampleHeight(gw.x, gw.z) + 1.35, gw.z).sub(origin);
        const projG = _v1.dot(_rayDir);
        if (projG > 0.5 && projG < hitDist) {
          const perpSq = _v1.lengthSq() - projG * projG;
          if (perpSq < 1.8 * 1.8) {
            hitDist = projG;
            hitGloo = gw;
          }
        }
      }

      // Check Moving & World Vehicles (distinguishes Armor Penetration vs Chassis Hull Impact!)
      for (let vi = 0; vi < this.vehicles.length; vi++) {
        const veh = this.vehicles[vi];
        if (veh.destroyed || veh === this.activeVehicle) continue;
        const vRadius = veh.id === 'train' || veh.id === 'bus' || veh.id === 'airplane' ? 4.2 : veh.id === 'ufo_saucer' ? 3.5 : 2.55;
        const vCenterY = veh.y + veh.altitude + 1.45;
        _v1.set(veh.x, vCenterY, veh.z).sub(origin);
        const projV = _v1.dot(_rayDir);
        if (projV > 0.8 && projV < hitDist) {
          const perpSq = _v1.lengthSq() - projV * projV;
          if (perpSq < vRadius * vRadius) {
            hitDist = projV;
            hitVehicle = veh;
            hitGloo = null;
            // Upper engine/cab/armor plate OR high-penetration caliber while vehicle still has armor plating
            const impactY = origin.y + _rayDir.y * projV;
            const highPen = w.category === 'SNIPER' || w.category === 'DMR' || w.category === 'LMG' || w.category === 'SPECIAL';
            const hitArmorZone = veh.armor > 0 && (highPen || impactY >= vCenterY + 0.15 || perpSq < (vRadius * 0.52) ** 2);
            vehicleHitZone = hitArmorZone ? 'vehicle_armor' : 'vehicle_chassis';
          }
        }
      }

      // Fast analytic capsule/sphere hit test against alive bots
      for (let i = 0; i < this.bots.length; i++) {
        const bot = this.bots[i];
        if (!bot.alive) continue;

        const crouchOff = bot.crouching ? -0.35 : 0;

        // Head center
        _v1.set(bot.x, bot.y + 1.72 + crouchOff, bot.z).sub(origin);
        const projHead = _v1.dot(_rayDir);
        if (projHead > 0 && projHead < hitDist) {
          const perpSq = _v1.lengthSq() - projHead * projHead;
          if (perpSq < 0.36 * 0.36) {
            hitDist = projHead;
            hitBot = bot;
            hitGloo = null;
            hitVehicle = null;
            isHeadshot = true;
            continue;
          }
        }

        // Torso center
        _v1.set(bot.x, bot.y + 1.05 + crouchOff * 0.6, bot.z).sub(origin);
        const projBody = _v1.dot(_rayDir);
        if (projBody > 0 && projBody < hitDist) {
          const perpSq = _v1.lengthSq() - projBody * projBody;
          if (perpSq < 0.64 * 0.64) {
            hitDist = projBody;
            hitBot = bot;
            hitGloo = null;
            hitVehicle = null;
            isHeadshot = false;
          }
        }
      }

      const endPoint = _v2.copy(origin).addScaledVector(_rayDir, hitDist);
      this.spawnTracer(
        _rayOrigin,
        endPoint,
        isHeadshot ? 0xf43f5e : hitVehicle ? (vehicleHitZone === 'vehicle_armor' ? 0x22d3ee : 0xf59e0b) : 0xfef08a
      );

      if (hitGloo) {
        hitGloo.hp -= w.damage;
        this.spawnImpactParticles(endPoint, 0x38bdf8);
        if (hitGloo.hp <= 0) {
          const idx = this.glooWallsList.indexOf(hitGloo);
          if (idx !== -1) {
            this.worldGroup.remove(hitGloo.mesh);
            disposeObject3D(hitGloo.mesh);
            this.glooWallsList.splice(idx, 1);
          }
        }
        continue;
      }

      if (hitVehicle) {
        const isArmorPierce = vehicleHitZone === 'vehicle_armor';
        const dmg = Math.round(w.damage * (isArmorPierce ? 1.35 : 0.88));
        if (isArmorPierce) {
          hitVehicle.armor = Math.max(0, hitVehicle.armor - Math.round(dmg * 0.72));
          hitVehicle.hp = Math.max(0, hitVehicle.hp - dmg);
          audioFX.vehicleArmorPierce();
          haptics.hitConfirm(true, false);
          this.spawnImpactParticles(endPoint, 0x22d3ee);
        } else {
          hitVehicle.hp = Math.max(0, hitVehicle.hp - dmg);
          audioFX.vehicleChassisHit();
          haptics.hitConfirm(false, false);
          this.spawnImpactParticles(endPoint, 0xf59e0b);
        }
        this.matchDamageDealt += dmg;
        this.hitmarkerTimer = 0.22;
        this.hitmarkerKind = vehicleHitZone;
        this.callbacks.onMissionProgress?.('vehicle_hits', 1);

        _screenProj.copy(endPoint).project(this.camera);
        if (_screenProj.z < 1) {
          this.callbacks.onDamagePopup({
            id: this.popupSeq++,
            amount: dmg,
            headshot: false,
            kind: vehicleHitZone,
            screenX: (_screenProj.x * 0.5 + 0.5) * this.container.clientWidth,
            screenY: (-_screenProj.y * 0.5 + 0.5) * this.container.clientHeight,
          });
        }

        if (hitVehicle.hp <= 0 && !hitVehicle.destroyed) {
          hitVehicle.destroyed = true;
          hitVehicle.speed = 0;
          hitVehicle.mesh.visible = false;
          this.spawnImpactParticles(endPoint, 0xf97316);
          this.spawnImpactParticles(endPoint, 0xfef08a);
          audioFX.vehicleCollision(1.0);
          haptics.vehicleCollision(1.0);
          this.callbacks.onToast(`VEHICLE DESTROYED: ${hitVehicle.cfg.name}`);
        }
        continue;
      }

      if (hitBot) {
        const dmg = Math.round(w.damage * (isHeadshot ? 1.85 : 1.0));
        const appliedDmg = Math.min(Math.max(0, hitBot.hp), dmg);
        this.matchDamageDealt += appliedDmg;
        hitBot.hp -= dmg;
        this.hitmarkerTimer = 0.16;
        this.hitmarkerKind = isHeadshot ? 'headshot' : 'hit';
        this.spawnImpactParticles(endPoint, isHeadshot ? 0xf43f5e : 0xfbbf24);

        // Intelligent Bot Reaction: deploy tactical Gloo Wall when hit and low HP!
        if (hitBot.hp > 0 && hitBot.hp < 55 && hitBot.glooCooldown <= 0) {
          hitBot.glooCooldown = 14;
          hitBot.tacticalState = 'cover';
          const ang = Math.atan2(this.playerX - hitBot.x, this.playerZ - hitBot.z);
          const gx = hitBot.x + Math.sin(ang) * 2.5;
          const gz = hitBot.z + Math.cos(ang) * 2.5;
          this.spawnGlooWallAt(gx, this.sampleHeight(gx, gz), gz, ang + Math.PI, 'ice_wall');
        }

        _screenProj.copy(endPoint).project(this.camera);
        if (_screenProj.z < 1) {
          const sx = (_screenProj.x * 0.5 + 0.5) * this.container.clientWidth;
          const sy = (-_screenProj.y * 0.5 + 0.5) * this.container.clientHeight;
          this.callbacks.onDamagePopup({
            id: this.popupSeq++,
            amount: dmg,
            headshot: isHeadshot,
            kind: isHeadshot ? 'headshot' : 'body',
            screenX: sx,
            screenY: sy,
          });
        }

        if (hitBot.hp <= 0) {
          const cause: RagdollCause = isHeadshot
            ? 'headshot'
            : w.category === 'SHOTGUN' || w.category === 'SPECIAL'
              ? 'shotgun'
              : 'bullet';
          const impScale = w.category === 'SHOTGUN' || w.category === 'SPECIAL' ? 10 : 6;
          this.eliminateBotByPlayer(
            hitBot,
            w.name,
            isHeadshot,
            cause,
            _rayDir.x * impScale,
            isHeadshot ? 2.4 : 1.5,
            _rayDir.z * impScale
          );
          if ((this.phase as GamePhase) === 'ended') return;
        } else if (isHeadshot) {
          audioFX.headshot();
          haptics.hitConfirm(true, false);
          this.hitstopTimer = 0.03;
        } else {
          audioFX.hit();
          haptics.hitConfirm(false, false);
        }
      }
    }

    if (this.weaponAmmo[this.weaponIdx] === 0 && this.weaponReserve[this.weaponIdx] > 0) {
      this.triggerReload();
    }
  }

  private eliminateBotByPlayer(
    bot: BotEntity,
    weaponName: string,
    isHeadshot: boolean,
    cause: RagdollCause,
    impX: number,
    impY: number,
    impZ: number
  ) {
    bot.alive = false;
    this.spawnPooledBotRagdoll(bot, cause, impX, impY, impZ);
    this.dropBotDeathLoot(bot);
    this.kills++;
    this.hitstopTimer = 0.045;
    audioFX.headshot();
    haptics.hitConfirm(isHeadshot, true);
    const streak = audioFX.playKillstreak(this.kills);
    if (streak) {
      this.callbacks.onKillstreak?.({
        id: this.killstreakSeq++,
        ...streak,
      });
      this.recordMatchEvent(
        'streak',
        `${streak.label} (${this.kills} KILLS)`,
        `Eliminated ${bot.name} with ${weaponName}`,
        bot.x,
        bot.z
      );
    } else {
      this.recordMatchEvent(
        isHeadshot ? 'headshot' : 'kill',
        isHeadshot ? `HEADSHOT: ${bot.name}` : `ELIMINATED: ${bot.name}`,
        `Neutralized with ${weaponName} in ${this.currentSector}`,
        bot.x,
        bot.z
      );
    }
    this.callbacks.onMissionProgress?.('eliminations', 1);
    if (isHeadshot) {
      this.callbacks.onMissionProgress?.('headshots', 1);
    }
    this.callbacks.onKillFeed({
      id: this.killFeedSeq++,
      killer: 'YOU',
      victim: bot.name,
      weapon: weaponName,
      headshot: isHeadshot,
    });
    const aliveLeft = this.getAliveCount();
    if (this.kills === 1 || this.kills % 5 === 0 || aliveLeft <= 5) {
      this.callbacks.onCombatEvent('elimination', this.currentSector, this.kills, this.hp, aliveLeft);
    }
    if (this.gameMode !== 'OPENWORLD' && aliveLeft <= 1) {
      this.finishMatch(true);
    }
  }

  private spawnTracer(start: THREE.Vector3, end: THREE.Vector3, hexColor: number) {
    if (this.tracers.length === 0) return;
    const t = this.tracers[this.tracerCursor];
    this.tracerCursor = (this.tracerCursor + 1) % this.tracers.length;
    const arr = t.posAttr.array as Float32Array;
    arr[0] = start.x;
    arr[1] = start.y;
    arr[2] = start.z;
    arr[3] = end.x;
    arr[4] = end.y;
    arr[5] = end.z;
    t.posAttr.needsUpdate = true;
    t.mat.color.setHex(hexColor);
    t.mat.opacity = 0.92;
    t.life = 0.08;
    t.maxLife = 0.08;
    t.active = true;
    t.line.visible = true;
  }

  private spawnImpactParticles(pos: THREE.Vector3, hexColor: number) {
    if (this.particles.length === 0) return;
    const count = this.isSoftwareGl ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      p.mesh.position.copy(pos);
      p.mat.color.setHex(hexColor);
      p.vx = (Math.random() - 0.5) * 6;
      p.vy = 1.5 + Math.random() * 4.5;
      p.vz = (Math.random() - 0.5) * 6;
      p.life = 0.34;
      p.active = true;
      p.mesh.visible = true;
    }
  }

  private spawnCharacterRagdoll(
    charMesh: THREE.Group,
    cause: RagdollCause,
    impulseX: number,
    impulseY: number,
    impulseZ: number,
    isPlayer: boolean
  ) {
    if (!isPlayer) {
      let botRagdollCount = 0;
      let oldestIdx = -1;
      for (let i = 0; i < this.ragdolls.length; i++) {
        if (!this.ragdolls[i].isPlayer) {
          botRagdollCount++;
          if (oldestIdx === -1) oldestIdx = i;
        }
      }
      if (botRagdollCount >= 8 && oldestIdx !== -1) {
        const old = this.ragdolls[oldestIdx];
        this.worldGroup.remove(old.root);
        disposeObject3D(old.root);
        if (old.droppedWeapon) {
          this.worldGroup.remove(old.droppedWeapon.mesh);
          disposeObject3D(old.droppedWeapon.mesh);
        }
        this.ragdolls.splice(oldestIdx, 1);
      }
    }

    const rd = createRagdoll(charMesh, this.worldGroup, {
      cause,
      impulseX,
      impulseY,
      impulseZ,
      isPlayer,
    });
    if (rd) {
      this.ragdolls.push(rd);
    }
  }

  private triggerPlayerElimination(cause: RagdollCause, impX: number, impZ: number) {
    if (this.playerEliminated || this.phase === 'ended') return;
    // Freeze the final 10-second combat sample right at elimination moment
    this.sampleKillcamRing(0.1, true);
    this.frozenDeathReplay = this.buildDeathReplayPayload(cause);

    this.playerEliminated = true;
    this.playerDeathTimer = 1.2;
    this.keys.clear();
    this.mouseFireDown = false;
    this.mouseAdsDown = false;
    this.mobileFire = false;
    this.mobileAds = false;
    this.mobileAscend = false;
    this.mobileDescend = false;
    this.mobileHandbrake = false;

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      this.activeVehicle = null;
      this.playerX = v.x + Math.cos(v.yaw) * 2.2;
      this.playerZ = v.z - Math.sin(v.yaw) * 2.2;
      this.playerY = this.sampleHeight(this.playerX, this.playerZ) + 0.5;
      if (this.playerMesh) {
        this.worldGroup.add(this.playerMesh);
        this.playerMesh.scale.set(1, 1, 1);
        this.playerMesh.position.set(this.playerX, this.playerY, this.playerZ);
        setCharacterWeaponStowed(this.playerMesh, false);
      }
    }

    if (this.playerMesh) {
      this.spawnCharacterRagdoll(this.playerMesh, cause, impX, 2.2, impZ, true);
    }
    this.emitHudSnapshot();
  }

  private updateRagdolls(dt: number) {
    for (let i = this.ragdolls.length - 1; i >= 0; i--) {
      const rd = this.ragdolls[i];
      stepRagdoll(
        rd,
        dt,
        (x, z) => this.sampleHeight(x, z),
        (x, z, r) => this.resolveBuildingCollision(x, z, r)
      );
      if (rd.finished) {
        if (rd.isPlayer) {
          rd.root.visible = false;
          if (rd.droppedWeapon) rd.droppedWeapon.mesh.visible = false;
        } else {
          this.worldGroup.remove(rd.root);
          disposeObject3D(rd.root);
          if (rd.droppedWeapon) {
            this.worldGroup.remove(rd.droppedWeapon.mesh);
            disposeObject3D(rd.droppedWeapon.mesh);
          }
        }
        this.ragdolls.splice(i, 1);
      }
    }
  }

  private triggerVehicleSpecial() {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    v.specialActive = !v.specialActive;
    if (v.id === 'train') {
      audioFX.whistle();
      haptics.vehicleBoost();
      this.callbacks.onToast('CG STEAM EXPRESS WHISTLE BLAST');
    } else if (
      v.id === 'carbon_v12' ||
      v.id === 'aero_p1' ||
      v.id === 'concept_gt' ||
      v.id === 'airplane' ||
      v.id === 'magic_broom' ||
      v.id === 'magic_carpet' ||
      v.id === 'boat'
    ) {
      v.speed = Math.min(v.cfg.maxSpeed * 1.28, v.speed + 12);
      audioFX.dispatchPing();
      haptics.vehicleBoost();
      this.callbacks.onToast(`${v.cfg.name}: ${v.cfg.special}`);
    } else {
      audioFX.click();
      haptics.tacticalTap();
      this.callbacks.onToast(`${v.cfg.name}: ${v.cfg.special} ${v.specialActive ? 'ENGAGED' : 'STOWED'}`);
    }
  }

  private findNearestVehicle(maxDist: number): VehicleEntity | null {
    let best: VehicleEntity | null = null;
    let bestD = maxDist;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.destroyed) continue;
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private renderFrame() {
    if (this.contextLost) return;
    const useComposer =
      !this.isSoftwareGl &&
      Boolean(this.composer) &&
      this.settings.graphicsQuality !== 'low' &&
      (this.settings.hdrBloom || this.settings.cinematicGrade);
    if (useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  // ==================== UPDATE LOOPS ====================
  private tick() {
    if (this.disposed) return;

    // Skip wasted GPU draws while browser tab is hidden; resume cleanly without a delta spike
    if (this.isTabHidden) {
      this.lastFrameTs = performance.now();
      this.scheduleNextFrame();
      return;
    }

    const now = performance.now();
    // Smooth 30 / 60 / 120 FPS frame pacing (eliminates 60Hz VSync jitter drops to 30 FPS)
    if (!this.isSoftwareGl && this.settings.fpsTarget < 120) {
      const minFrameMs = this.settings.fpsTarget <= 30 ? 28.5 : 12.5;
      if (now - this.lastRenderTs < minFrameMs) {
        this.scheduleNextFrame();
        return;
      }
    }
    this.lastRenderTs = now;

    const rawDt = Math.max(0.001, (now - this.lastFrameTs) / 1000);
    this.lastFrameTs = now;
    const dt = Math.min(rawDt, 0.05);

    this.fpsFrames++;
    this.fpsAccum += rawDt;
    if (this.fpsAccum >= 0.25) {
      const fps = Math.round(this.fpsFrames / this.fpsAccum);
      const frameTimeMs = Math.round((this.fpsAccum / this.fpsFrames) * 1000 * 10) / 10;
      this.telemetry = {
        fps,
        frameTimeMs,
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
      };
      this.fpsFrames = 0;
      this.fpsAccum = 0;

      // Adaptive Dynamic Resolution Scaling (GPU only, with hysteresis + 2.2s cooldown to prevent thrashing)
      if (!this.isSoftwareGl && this.phase === 'playing') {
        this.emaFrameMs = this.emaFrameMs * 0.72 + frameTimeMs * 0.28;
        const targetBudgetMs = this.settings.fpsTarget <= 30 ? 36 : 21.5;
        const recoverBudgetMs = this.settings.fpsTarget <= 30 ? 26 : 15.2;
        if (now - this.lastDrsAdjustTs > 2200) {
          let nextScale = this.drsScale;
          if (this.emaFrameMs > targetBudgetMs && this.drsScale > 0.74) {
            nextScale = Math.max(0.74, Math.round((this.drsScale - 0.08) * 100) / 100);
          } else if (this.emaFrameMs < recoverBudgetMs && this.drsScale < 1) {
            nextScale = Math.min(1, Math.round((this.drsScale + 0.06) * 100) / 100);
          }
          if (nextScale !== this.drsScale) {
            this.drsScale = nextScale;
            this.lastDrsAdjustTs = now;
            const effRatio = Math.max(0.7, this.basePixelRatio * this.drsScale);
            this.renderer.setPixelRatio(effRatio);
            if (this.composer) this.composer.setPixelRatio(effRatio);
            this.syncPostFxResolution(
              Math.max(1, this.container.clientWidth),
              Math.max(1, this.container.clientHeight),
              effRatio
            );
          }
        }
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.renderFrame();
      this.scheduleNextFrame();
      return;
    }

    this.elapsedTime += dt;

    if (this.killcamActive) {
      this.updateKillcam(dt);
    } else if (this.phase === 'lobby') {
      this.updateLobby(dt);
    } else if (this.phase === 'playing') {
      this.updateGameplay(dt);
    } else if (this.phase === 'ended' && this.ragdolls.length > 0) {
      this.updateRagdolls(dt);
      this.updateFx(dt);
    }

    this.renderFrame();
    this.scheduleNextFrame();
  }

  private updateLobby(dt: number) {
    if (this.lobbyHeroMesh) {
      this.lobbyHeroMesh.rotation.y = this.lobbyHeroYaw;
      const rig = this.lobbyHeroMesh.userData as CharacterRigData;
      if (rig) {
        if (this.lobbyEmoteId) {
          this.lobbyEmoteElapsed += dt;
          applyEmotePose(rig, this.lobbyEmoteId, this.lobbyEmoteElapsed);
          if (this.lobbyEmoteElapsed >= this.lobbyEmoteDuration) {
            this.lobbyEmoteId = null;
            rig.bodyGroup.position.set(0, 0, 0);
            rig.bodyGroup.rotation.set(0, 0, 0);
            rig.leftLeg.rotation.set(0, 0, 0);
            rig.rightLeg.rotation.set(0, 0, 0);
            rig.leftKnee.rotation.set(0, 0, 0);
            rig.rightKnee.rotation.set(0, 0, 0);
          }
        } else {
          const breathe = Math.sin(this.elapsedTime * 1.9);
          rig.bodyGroup.position.y = breathe * 0.014;
          rig.bodyGroup.rotation.set(0, 0, 0);
          rig.torsoGroup.rotation.set(breathe * 0.02, 0, 0);
          rig.headGroup.rotation.set(0, Math.sin(this.elapsedTime * 0.65) * 0.06, 0);
          rig.leftLeg.rotation.set(0, 0, 0.04);
          rig.rightLeg.rotation.set(0, 0, -0.04);
          rig.leftKnee.rotation.set(0, 0, 0);
          rig.rightKnee.rotation.set(0, 0, 0);
          // Confident tactical idle stance matching lobby showcase
          rig.rightArm.rotation.set(-0.32 + breathe * 0.025, 0.08, -0.14);
          rig.rightElbow.rotation.set(-0.52, 0, 0);
          rig.leftArm.rotation.set(-0.42 + breathe * 0.025, -0.22, 0.16);
          rig.leftElbow.rotation.set(-0.68, 0, 0);
        }
        if (rig.auraGroup) {
          rig.auraGroup.rotation.z += dt * 1.2;
        }
      }
    }

    if (this.lobbyWolfMesh) {
      const wolfRig = this.lobbyWolfMesh.userData as {
        bodyPivot?: THREE.Group;
        headGroup?: THREE.Group;
        tailPivot?: THREE.Group;
      };
      const wBreath = Math.sin(this.elapsedTime * 2.4);
      if (wolfRig.bodyPivot) {
        wolfRig.bodyPivot.position.y = 0.42 + wBreath * 0.015;
      }
      if (wolfRig.headGroup) {
        wolfRig.headGroup.rotation.y = Math.sin(this.elapsedTime * 0.85) * 0.16;
        wolfRig.headGroup.rotation.x = 0.06 + wBreath * 0.03;
      }
      if (wolfRig.tailPivot) {
        wolfRig.tailPivot.rotation.y = Math.sin(this.elapsedTime * 3.1) * 0.22;
      }
    }

    if (this.lobbyPortalVortex) {
      const mat = this.lobbyPortalVortex.material as THREE.MeshBasicMaterial;
      if (mat.map) {
        mat.map.offset.y = (this.elapsedTime * 0.06) % 1;
      }
      mat.opacity = 0.9 + Math.sin(this.elapsedTime * 2.6) * 0.06;
    }

    if (this.lobbyPortalHalo) {
      this.lobbyPortalHalo.rotation.z = this.elapsedTime * 0.24;
    }

    if (this.lobbyVehicleMesh) {
      this.animateVehicleRig(this.lobbyVehicleMesh, dt, 0.65, false);
    }

    if (this.lobbyPollen) {
      this.lobbyPollen.rotation.y += dt * 0.025;
    }

    const damp = 1 - Math.exp(-5.5 * dt);
    const aspect = this.camera.aspect || 1.6;
    const narrowFactor = aspect < 1.35 ? Math.min(2.35, 1.35 / Math.max(0.46, aspect)) : 1.0;
    if (this.lobbyCamMode === 'garage') {
      _camTarget.set(
        14.5 + (narrowFactor - 1) * 2.2,
        2.85 + (narrowFactor - 1) * 0.45,
        2.2 + (narrowFactor - 1) * 2.8
      );
      _camLook.set(10.0, 1.25, -4.6);
    } else if (this.lobbyCamMode === 'wide') {
      const sway = Math.sin(this.elapsedTime * 0.28) * 1.15;
      _camTarget.set(
        -2.4 + sway,
        3.25 + (narrowFactor - 1) * 0.35,
        8.1 * narrowFactor
      );
      _camLook.set(1.2, 1.45, -1.6);
    } else {
      _camTarget.set(0.0, 1.56 + (narrowFactor - 1) * 0.14, 4.45 * narrowFactor);
      _camLook.set(0.06, 1.12, -0.4);
    }
    this.camera.position.lerp(_camTarget, damp);
    this.camera.lookAt(_camLook);
  }

  private animateVehicleRig(mesh: THREE.Group, dt: number, wheelSpin: number, specialActive: boolean) {
    const rig = mesh.userData as VehicleRigData;
    if (!rig) return;
    for (let i = 0; i < rig.wheels.length; i++) {
      rig.wheels[i].rotation.x += wheelSpin * dt * 2.4;
    }
    if (rig.extras.cutterReel) {
      rig.extras.cutterReel.rotation.x += dt * (specialActive ? 7.5 : 3.2);
    }
    if (rig.extras.frontScoop) {
      const targetRot = specialActive ? -0.52 : 0;
      rig.extras.frontScoop.rotation.x += (targetRot - rig.extras.frontScoop.rotation.x) * (1 - Math.exp(-6 * dt));
    }
    if (rig.extras.dumpBed) {
      const targetRot = specialActive ? -0.45 : 0;
      rig.extras.dumpBed.rotation.x += (targetRot - rig.extras.dumpBed.rotation.x) * (1 - Math.exp(-5 * dt));
    }
    if (rig.extras.mainRotor) {
      rig.extras.mainRotor.rotation.y += dt * (specialActive ? 22 : 12);
    }
    if (rig.extras.tailRotor) {
      rig.extras.tailRotor.rotation.x += dt * (specialActive ? 26 : 14);
    }
    if (rig.extras.propeller) {
      rig.extras.propeller.rotation.z += dt * (specialActive ? 28 : 13);
    }
    if (rig.extras.magicGlow) {
      rig.extras.magicGlow.rotation.z += dt * 3.8;
      const sc = 1 + Math.sin(this.elapsedTime * 7) * 0.12;
      rig.extras.magicGlow.scale.set(sc, sc, sc);
    }
    if (rig.extras.carpetSegments) {
      for (let i = 0; i < rig.extras.carpetSegments.length; i++) {
        rig.extras.carpetSegments[i].position.y =
          0.92 + Math.sin(this.elapsedTime * 5.2 + i * 0.72) * 0.08;
      }
    }
    if (rig.extras.sirens) {
      const flash = Math.sin(this.elapsedTime * 14) > 0;
      (rig.extras.sirens[0].material as THREE.MeshBasicMaterial).color.setHex(flash ? 0xff1111 : 0x450a0a);
      (rig.extras.sirens[1].material as THREE.MeshBasicMaterial).color.setHex(!flash ? 0xfbbf24 : 0x451a03);
    }
    if (rig.extras.steamPuffs) {
      for (let i = 0; i < rig.extras.steamPuffs.length; i++) {
        const puff = rig.extras.steamPuffs[i];
        const ph = ((puff.userData.phase as number) + dt * (specialActive ? 1.2 : 0.45)) % 1;
        puff.userData.phase = ph;
        puff.position.y = 4.55 + ph * 3.8;
        puff.position.z = 5.05 - ph * 1.9;
        const s = 0.6 + ph * 1.8;
        puff.scale.set(s, s, s);
        (puff.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.58;
      }
    }
  }

  private resolveBuildingCollision(x: number, z: number, radius: number, allowOcean = false): { x: number; z: number } {
    let rx = x;
    let rz = z;
    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      const dx = rx - b.x;
      const dz = rz - b.z;
      const ox = b.halfW + radius - Math.abs(dx);
      const oz = b.halfD + radius - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) {
          rx += dx >= 0 ? ox : -ox;
        } else {
          rz += dz >= 0 ? oz : -oz;
        }
      }
    }
    // Also collide gently with Gloo Walls
    for (let i = 0; i < this.glooWallsList.length; i++) {
      const gw = this.glooWallsList[i];
      const dx = rx - gw.x;
      const dz = rz - gw.z;
      const d = Math.hypot(dx, dz);
      const minD = 1.55 + radius;
      if (d > 0.01 && d < minD) {
        const push = minD - d;
        rx += (dx / d) * push;
        rz += (dz / d) * push;
      }
    }

    const r = Math.hypot(rx, rz);
    const maxR = allowOcean ? HALF_WORLD + 230 : HALF_WORLD - 22;
    if (r > maxR) {
      const s = maxR / r;
      rx *= s;
      rz *= s;
    }
    return { x: rx, z: rz };
  }

  private updateDynamicWeather(dt: number) {
    if (this.weatherOverride === 'biome') {
      this.weatherCycleTimer -= dt;
      if (this.weatherCycleTimer <= 0) {
        const order: DynamicWeatherState[] = ['clear', 'fog', 'rain'];
        const nextIdx = (order.indexOf(this.weatherCycleState) + 1) % order.length;
        this.weatherCycleState = order[nextIdx];
        this.weatherCycleTimer = this.weatherCycleState === 'clear' ? 52 : 44;
        this.applyAtmosphere();
        const label =
          this.weatherCycleState === 'rain'
            ? 'WEATHER SHIFT: MONSOON RAIN (WET ROADS & REDUCED GRIP)'
            : this.weatherCycleState === 'fog'
              ? 'WEATHER SHIFT: DENSE FOG (LOW VISIBILITY)'
              : 'WEATHER SHIFT: CLEAR SKIES';
        this.callbacks.onToast(label);
      }
    }

    const activeWeather: DynamicWeatherState =
      this.weatherOverride === 'storm'
        ? 'rain'
        : this.weatherOverride === 'clear'
          ? 'clear'
          : this.weatherCycleState;

    // Record daily mission metric when surviving in Fog or Rain
    if (activeWeather === 'fog' || activeWeather === 'rain') {
      this.weatherMissionAccum += dt;
      if (this.weatherMissionAccum >= 5) {
        const sec = Math.floor(this.weatherMissionAccum);
        this.weatherMissionAccum -= sec;
        this.callbacks.onMissionProgress?.('weather_seconds', sec);
      }
    }

    // Animate 3D falling rain streaks around camera
    if (this.rainLines && this.rainPositions && activeWeather === 'rain') {
      this.rainLines.visible = true;
      const cx = this.camera.position.x;
      const cy = this.camera.position.y;
      const cz = this.camera.position.z;
      const arr = this.rainPositions;
      const dropSpeed = 38 * dt;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= dropSpeed;
        arr[i + 4] -= dropSpeed;
        arr[i] -= 2.2 * dt;
        arr[i + 3] -= 2.2 * dt;
        if (arr[i + 1] < cy - 10) {
          const rx = cx + (Math.random() - 0.5) * 78;
          const ry = cy + 16 + Math.random() * 24;
          const rz = cz + (Math.random() - 0.5) * 78;
          arr[i] = rx;
          arr[i + 1] = ry;
          arr[i + 2] = rz;
          arr[i + 3] = rx - 0.16;
          arr[i + 4] = ry - 1.5;
          arr[i + 5] = rz;
        }
      }
      (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else if (this.rainLines) {
      this.rainLines.visible = false;
    }
  }

  private updateCropsAndLoot(dt: number) {
    // 1. Khet Harvestable Crops (regrow + Harvester/Tractor auto-harvest)
    const harvestingVehicle =
      this.activeVehicle && (this.activeVehicle.id === 'harvester' || this.activeVehicle.id === 'tractor');
    let autoHarvested = 0;
    for (let i = 0; i < this.crops.length; i++) {
      const c = this.crops[i];
      if (c.harvested) {
        c.regrowTimer -= dt;
        if (c.regrowTimer <= 0) {
          c.harvested = false;
          c.mesh.visible = true;
        }
        continue;
      }
      if (harvestingVehicle && Math.hypot(c.x - this.playerX, c.z - this.playerZ) < 5.2) {
        c.harvested = true;
        c.regrowTimer = 35;
        c.mesh.visible = false;
        autoHarvested++;
        _v1.set(c.x, c.y + 0.6, c.z);
        this.spawnImpactParticles(_v1, 0xfacc15);
      }
    }
    if (autoHarvested > 0) {
      this.callbacks.onMissionProgress?.('crops_harvested', autoHarvested);
      this.callbacks.onToast(`HARVESTED ${autoHarvested} KHET CROPS!`);
      audioFX.dispatchPing();
    }

    // 2. Ground Loot spin, Auto-Loot (Basic Items) & Manual Pickup Prompt
    const isBasicLootKind = (k: GroundLootKind) => k !== 'weapon';
    let bestPrompt = '';
    let bestPromptDist = 99;

    for (let i = 0; i < this.groundLoot.length; i++) {
      const item = this.groundLoot[i];
      if (item.collected) continue;
      const dist = Math.hypot(item.x - this.playerX, item.z - this.playerZ);
      if (dist < 42) {
        item.mesh.rotation.y += dt * 2.1;
      }
      if (!this.activeVehicle && dist < 2.35 && this.settings.autoPickupLoot && isBasicLootKind(item.kind)) {
        item.collected = true;
        item.mesh.visible = false;
        this.applyGroundLootPickup(item);
      } else if (!this.activeVehicle && dist < 3.15 && dist < bestPromptDist) {
        bestPromptDist = dist;
        bestPrompt = item.kind === 'weapon' ? `[E] EQUIP ${item.label}` : `[E] PICK UP ${item.label}`;
      }
    }

    // 2b. Procedural Tier-Based Loot Chests animation & proximity open
    for (let i = 0; i < this.lootChests.length; i++) {
      const ch = this.lootChests[i];
      if (ch.opened) {
        if (ch.openAnim < 1) {
          ch.openAnim = Math.min(1, ch.openAnim + dt * 3.8);
          const lidGroup = ch.mesh.userData.lidGroup as THREE.Group | undefined;
          const beacon = ch.mesh.userData.beacon as THREE.Mesh | undefined;
          if (lidGroup) lidGroup.rotation.x = -ch.openAnim * 1.72;
          if (beacon) beacon.visible = false;
        }
        continue;
      }
      const dist = Math.hypot(ch.x - this.playerX, ch.z - this.playerZ);
      if (!this.activeVehicle && dist < 1.95 && this.settings.autoPickupLoot) {
        this.openLootChest(ch);
      } else if (!this.activeVehicle && dist < 3.45 && dist < bestPromptDist) {
        bestPromptDist = dist;
        bestPrompt = `[E] OPEN ${ch.tier.toUpperCase()} CHEST`;
      }
    }

    this.nearbyLootPrompt = bestPrompt;

    // 3. Gloo Walls lifetime decay
    for (let i = this.glooWallsList.length - 1; i >= 0; i--) {
      const gw = this.glooWallsList[i];
      gw.life -= dt;
      if (gw.life <= 0) {
        this.worldGroup.remove(gw.mesh);
        disposeObject3D(gw.mesh);
        this.glooWallsList.splice(i, 1);
      }
    }
  }

  private openLootChest(ch: LootChestEntity) {
    if (ch.opened) return;
    ch.opened = true;
    const wDef = getWeaponById(ch.weaponId);
    const slot = wDef.melee ? 2 : this.weaponIdx;
    this.activeWeapons[slot] = wDef;
    this.weaponAmmo[slot] = wDef.magSize;
    this.weaponReserve[slot] = Math.max(this.weaponReserve[slot], wDef.maxReserve);
    if (slot === this.weaponIdx && this.playerMesh) {
      equipCharacterWeapon(this.playerMesh, wDef, this.selectedSkin);
    }
    this.medkits += ch.medkits;
    this.glooWallsCount += ch.gloo;
    this.maxArmorHp = Math.max(this.maxArmorHp, 100);
    this.armorHp = Math.min(this.maxArmorHp, this.armorHp + ch.armor);
    for (let s = 0; s < 3; s++) {
      if (!this.activeWeapons[s].melee) {
        this.weaponReserve[s] += ch.ammo;
      }
    }
    _v1.set(ch.x, ch.y + 0.85, ch.z);
    const sparkColor =
      ch.tier === 'legendary' ? 0xf59e0b : ch.tier === 'epic' ? 0xc084fc : ch.tier === 'rare' ? 0x38bdf8 : 0x4ade80;
    this.spawnImpactParticles(_v1, sparkColor);
    audioFX.chestOpen(ch.tier);
    haptics.tacticalTap();
    this.callbacks.onMissionProgress?.('chests_opened', 1);
    this.callbacks.onMissionProgress?.('loot_collected', 1);
    this.recordMatchEvent(
      'loot',
      `${ch.tier.toUpperCase()} CHEST LOOTED`,
      `Acquired ${wDef.name} (+${ch.armor} armor, +${ch.medkits} medkit)`,
      ch.x,
      ch.z
    );
    this.callbacks.onToast(`${ch.tier.toUpperCase()} CHEST: ${wDef.name} +${ch.medkits} MED +${ch.gloo} GLOO +${ch.armor} ARMOR`);
    this.emitHudSnapshot();
  }

  public interactNearbyLoot(): boolean {
    if (this.phase !== 'playing' || this.activeVehicle) return false;
    // Prioritize unopened Loot Chest within 3.6m
    let bestChest: LootChestEntity | null = null;
    let bestChestDist = 3.6;
    for (let i = 0; i < this.lootChests.length; i++) {
      const ch = this.lootChests[i];
      if (ch.opened) continue;
      const d = Math.hypot(ch.x - this.playerX, ch.z - this.playerZ);
      if (d < bestChestDist) {
        bestChestDist = d;
        bestChest = ch;
      }
    }
    if (bestChest) {
      this.openLootChest(bestChest);
      return true;
    }

    // Otherwise manually collect nearest ground loot item within 3.3m
    let bestItem: GroundLootEntity | null = null;
    let bestItemDist = 3.3;
    for (let i = 0; i < this.groundLoot.length; i++) {
      const item = this.groundLoot[i];
      if (item.collected) continue;
      const d = Math.hypot(item.x - this.playerX, item.z - this.playerZ);
      if (d < bestItemDist) {
        bestItemDist = d;
        bestItem = item;
      }
    }
    if (bestItem) {
      bestItem.collected = true;
      bestItem.mesh.visible = false;
      this.applyGroundLootPickup(bestItem);
      return true;
    }
    return false;
  }

  private applyGroundLootPickup(item: GroundLootEntity, explicitSlot?: 0 | 1 | 2) {
    if (item.kind === 'ammo') {
      for (let s = 0; s < 3; s++) {
        if (!this.activeWeapons[s].melee) {
          this.weaponReserve[s] += item.amount;
        }
      }
    } else if (item.kind === 'medkit') {
      this.medkits += item.amount;
      this.bandages += 1;
    } else if (item.kind === 'gloo') {
      this.glooWallsCount += item.amount;
    } else if (item.kind === 'armor' || item.kind === 'helmet') {
      this.maxArmorHp = Math.max(this.maxArmorHp, 100);
      this.armorHp = Math.min(this.maxArmorHp, this.armorHp + (item.kind === 'armor' ? item.amount : 25));
      if (item.kind === 'armor') this.armorKits += 1;
    } else if (item.kind === 'bag') {
      for (let s = 0; s < 3; s++) {
        if (!this.activeWeapons[s].melee) {
          this.weaponReserve[s] += item.amount;
        }
      }
      this.glooWallsCount += 1;
      this.energyDrinks += 1;
    } else if (item.kind === 'weapon' && item.weaponId) {
      const wDef = getWeaponById(item.weaponId);
      const slot: 0 | 1 | 2 =
        explicitSlot !== undefined
          ? explicitSlot
          : wDef.melee
            ? 2
            : this.weaponIdx === 2
              ? 0
              : (this.weaponIdx as 0 | 1);
      const prevWeapon = this.activeWeapons[slot];
      if (prevWeapon && prevWeapon.id !== wDef.id && prevWeapon.id !== 'daranti') {
        // Drop replaced gun onto the map so heroes can swap guns naturally!
        this.spawnGroundLoot(item.x + 0.6, item.z + 0.4, 'weapon', Math.random, prevWeapon.id);
      }
      this.activeWeapons[slot] = wDef;
      this.weaponAmmo[slot] = wDef.magSize;
      this.weaponReserve[slot] = wDef.maxReserve;
      this.weaponIdx = slot;
      if (this.playerMesh) {
        equipCharacterWeapon(this.playerMesh, wDef, this.selectedSkin);
      }
    }
    audioFX.dispatchPing();
    haptics.tacticalTap();
    this.callbacks.onMissionProgress?.('loot_collected', 1);
    this.callbacks.onToast(`EQUIPPED / LOOTED: ${item.label}`);
    this.emitHudSnapshot();
  }

  private updateGameplay(dt: number) {
    const oceanMat = this.oceanMesh?.material as THREE.MeshPhysicalMaterial | undefined;
    if (oceanMat?.bumpMap) {
      oceanMat.bumpMap.offset.x = (oceanMat.bumpMap.offset.x + dt * 0.018) % 1;
      oceanMat.bumpMap.offset.y = (oceanMat.bumpMap.offset.y + dt * 0.012) % 1;
    }

    // Dynamic weather cycle (clear / fog / rain)
    this.updateDynamicWeather(dt);

    // Cooldowns & timers
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.meleeSwingTimer > 0) this.meleeSwingTimer = Math.max(0, this.meleeSwingTimer - dt);
    if (this.liftCooldown > 0) this.liftCooldown = Math.max(0, this.liftCooldown - dt);
    if (this.supplyDropCooldown > 0) this.supplyDropCooldown = Math.max(0, this.supplyDropCooldown - dt);
    if (this.mapWaypoint && this.waypointBeaconMesh && this.waypointBeaconMesh.visible) {
      this.waypointBeaconMesh.rotation.y += dt * 1.4;
      if (Math.hypot(this.mapWaypoint.x - this.playerX, this.mapWaypoint.z - this.playerZ) < 14) {
        this.mapWaypoint = null;
        this.waypointBeaconMesh.visible = false;
        audioFX.dispatchPing();
        this.callbacks.onToast('WAYPOINT REACHED');
      }
    }
    if (this.hitmarkerTimer > 0) {
      this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
      if (this.hitmarkerTimer === 0) this.hitmarkerKind = 'none';
    }
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    this.recoilOffset *= Math.exp(-10 * dt);
    this.cameraShake *= Math.exp(-12 * dt);

    // 5-Second Cinematic Intro Flyby -> 15-Second Matchmaking Staging Countdown -> Transport Plane Jump!
    if (this.matchStage === 'flyby') {
      this.flybyElapsed += dt;
      if (this.flybyElapsed >= this.flybyDuration) {
        this.finishIntroFlyby();
      }
    } else if (this.matchStage === 'staging') {
      this.stageCountdown = Math.max(0, this.stageCountdown - dt);
      if (this.stageCountdown <= 0) {
        this.launchAirdropJump();
      }
    }

    // Animate Transport Plane flying across the sky after drop launch
    if (this.transportPlaneMesh && this.transportPlaneMesh.visible) {
      this.planeProgress += dt * 42;
      this.transportPlaneMesh.position.set(
        this.planeOriginX + this.planeDirX * this.planeProgress,
        148 + Math.sin(this.elapsedTime * 1.4) * 1.2,
        this.planeOriginZ + this.planeDirZ * this.planeProgress
      );
      if (this.planeProgress > 760) {
        this.transportPlaneMesh.visible = false;
      }
    }

    // Animate 3D Tactical Lift Pads & detect if hero is standing near one
    let onLiftPad = false;
    for (let i = 0; i < this.liftPads.length; i++) {
      const lp = this.liftPads[i];
      const d = Math.hypot(lp.x - this.playerX, lp.z - this.playerZ);
      if (d < 3.4) onLiftPad = true;
      if (d < 65) {
        const ring = lp.mesh.userData.ring as THREE.Mesh | undefined;
        if (ring) ring.rotation.z += dt * 2.2;
      }
    }
    this.nearLiftPad = onLiftPad;

    // Passive EP -> HP regeneration (Energy Drink effect)
    if (this.ep > 0 && this.hp > 0 && this.hp < this.maxHp) {
      this.epRegenAccum += dt;
      if (this.epRegenAccum >= 1.0) {
        this.epRegenAccum = 0;
        const healAmt = Math.min(3, this.ep, this.maxHp - this.hp);
        this.hp += healAmt;
        this.ep = Math.max(0, this.ep - healAmt);
      }
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    }
    const pRig = this.playerMesh?.userData as CharacterRigData | undefined;
    const wRig = pRig?.weaponGroup?.userData as { flashGroup?: THREE.Group; muzzleTip?: THREE.Object3D } | undefined;
    if (wRig?.flashGroup) {
      const flashActive = this.muzzleFlashTimer > 0;
      wRig.flashGroup.visible = flashActive;
      if (flashActive && wRig.muzzleTip) {
        wRig.muzzleTip.getWorldPosition(_v4);
        this.muzzleLight.position.copy(_v4);
        this.muzzleLight.intensity = 3.2;
      } else {
        this.muzzleLight.intensity = 0;
      }
    } else {
      this.muzzleLight.intensity = 0;
    }

    // Reload completion
    if (this.reloadTimer > 0) {
      this.reloadTimer = Math.max(0, this.reloadTimer - dt);
      if (this.reloadTimer === 0) {
        const w = this.activeWeapons[this.weaponIdx];
        const needed = w.magSize - this.weaponAmmo[this.weaponIdx];
        const take = Math.min(needed, this.weaponReserve[this.weaponIdx]);
        this.weaponAmmo[this.weaponIdx] += take;
        this.weaponReserve[this.weaponIdx] -= take;
      }
    }

    // Automatic firing when trigger held (on foot or Vehicle Passenger seat, disabled during flyby)
    if (
      this.matchStage !== 'flyby' &&
      (this.mouseFireDown || this.mobileFire) &&
      this.activeWeapons[this.weaponIdx].auto &&
      (!this.activeVehicle || this.playerSeatIndex > 0)
    ) {
      this.tryFireWeapon();
    }

    if (this.selectedHero === 'royal_dj' && this.hp > 0 && this.hp < this.maxHp) {
      this.regenAccum += dt;
      if (this.regenAccum >= 1.5) {
        this.regenAccum = 0;
        this.hp = Math.min(this.maxHp, this.hp + 2);
      }
    }

    if (this.vehicleCollisionCooldown > 0) {
      this.vehicleCollisionCooldown = Math.max(0, this.vehicleCollisionCooldown - dt);
    }

    if (this.playerEliminated) {
      this.playerDeathTimer -= dt;
      this.updateRagdolls(dt);
      this.updateFx(dt);
      if (this.playerMesh) {
        const sinY = Math.sin(this.playerYaw);
        const cosY = Math.cos(this.playerYaw);
        _camTarget.set(
          this.playerMesh.position.x + sinY * 5.8,
          this.playerMesh.position.y + 3.4,
          this.playerMesh.position.z + cosY * 5.8
        );
        this.camera.position.lerp(_camTarget, 1 - Math.exp(-3.5 * dt));
        _camLook.set(this.playerMesh.position.x, this.playerMesh.position.y + 0.45, this.playerMesh.position.z);
        this.camera.lookAt(_camLook);
      }
      if (this.playerDeathTimer <= 0) {
        this.finishMatch(false);
      }
      return;
    }

    const flybyLocked = this.matchStage === 'flyby';
    const rawForward = flybyLocked
      ? 0
      : (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
        this.mobileMoveY;
    if (rawForward < -0.15 || this.activeVehicle || flybyLocked) {
      this.autoSprintLocked = false;
    }
    const forwardInput = !flybyLocked && !this.activeVehicle && this.autoSprintLocked && rawForward >= 0 ? 1 : rawForward;
    const strafeInput = flybyLocked
      ? 0
      : (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
        this.mobileMoveX;

    if (this.matchStage === 'skydive' || this.matchStage === 'parachute') {
      this.updatePlayerAirborneDrop(dt, forwardInput, strafeInput);
    } else if (this.activeVehicle) {
      this.updateActiveVehicle(dt, forwardInput, strafeInput);
    } else {
      this.updatePlayerOnFoot(dt, forwardInput, strafeInput);
    }

    // Update all unoccupied vehicles (live AI rail trains, highway convoys & patrolling UFO!)
    const railTrackObj = getRailwayTrack();
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === this.activeVehicle || v.destroyed) continue;
      if (v.aiPatrol) {
        if (v.aiPatrol.mode === 'rail' && v.onRail && railTrackObj) {
          const totalLen = Math.max(1, railTrackObj.totalLength);
          v.railT = (v.railT + (v.aiPatrol.speed * dt) / totalLen + 1) % 1;
          const samp = sampleRailAtT(v.railT, (x, z) => this.sampleHeight(x, z));
          if (samp) {
            v.x = samp.x;
            v.y = samp.y;
            v.z = samp.z;
            v.yaw = samp.yaw;
            v.speed = v.aiPatrol.speed;
            v.mesh.position.set(v.x, v.y + 0.05, v.z);
            v.mesh.rotation.set(0, v.yaw, 0, 'YXZ');
            this.animateVehicleRig(v.mesh, dt, v.speed * 0.45, true);
          }
        } else if (v.aiPatrol.mode === 'loop') {
          const angStep = (v.aiPatrol.speed / Math.max(12, v.aiPatrol.radius)) * dt;
          v.aiPatrol.angle += angStep;
          const nx = v.aiPatrol.cx + Math.cos(v.aiPatrol.angle) * v.aiPatrol.radius;
          const nz = v.aiPatrol.cz + Math.sin(v.aiPatrol.angle) * v.aiPatrol.radius;
          const dx = nx - v.x;
          const dz = nz - v.z;
          v.x = nx;
          v.z = nz;
          v.y = this.sampleHeight(v.x, v.z);
          v.altitude = v.aiPatrol.altitude > 0 ? v.aiPatrol.altitude + Math.sin(this.elapsedTime * 2.2) * 1.1 : 0;
          v.yaw = Math.atan2(dx, dz);
          v.speed = v.aiPatrol.speed;
          v.mesh.position.set(v.x, v.y + v.altitude + 0.05, v.z);
          v.mesh.rotation.set(0, v.yaw, 0, 'YXZ');
          this.animateVehicleRig(v.mesh, dt, v.speed * 0.45, v.altitude > 0);
        }
      } else {
        this.animateVehicleRig(v.mesh, dt, 0, false);
      }
    }

    // Step wildlife animals (Tigers, Elephants, Deer, Cows, Crocodiles, Eagles)
    stepWildlife(this.wildlife, dt, this.playerX, this.playerZ, (x, z) => this.sampleHeight(x, z));

    // Step harvestable Khet crops, ground loot pickups & Gloo wall timers
    this.updateCropsAndLoot(dt);

    // Update supply crates & pickup detection
    for (let i = 0; i < this.crates.length; i++) {
      const c = this.crates[i];
      if (c.collected) continue;
      if (c.falling) {
        c.y = Math.max(c.targetY, c.y - dt * 13);
        c.mesh.position.y = c.y;
        if (c.y <= c.targetY + 0.05) {
          c.falling = false;
        }
      }
      if (!c.falling && Math.hypot(c.x - this.playerX, c.z - this.playerZ) < 3.2) {
        c.collected = true;
        c.mesh.visible = false;
        this.medkits += 1;
        this.glooWallsCount += 2;
        this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 40);
        for (let s = 0; s < 3; s++) {
          if (!this.activeWeapons[s].melee) this.weaponReserve[s] += 40;
        }
        audioFX.dispatchPing();
        haptics.tacticalTap();
        this.callbacks.onMissionProgress?.('loot_collected', 1);
        this.callbacks.onToast('LOOTED SUPPLY CRATE (+MEDKIT, +2 GLOO, +ARMOR, +AMMO)');
      }
    }

    this.updateBots(dt);
    this.updateSafeZone(dt);
    this.updateRagdolls(dt);
    this.updateFx(dt);

    if (this.matchStage === 'combat' && !this.playerEliminated) {
      this.sampleKillcamRing(dt);
    }

    this.sectorCheckAccum += dt;
    if (this.sectorCheckAccum >= 0.35) {
      this.sectorCheckAccum = 0;
      this.checkLandmarkSector();
    }
    this.updateGameplayCamera(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.drawMinimap();
      this.emitHudSnapshot();
    }
  }

  private updatePlayerAirborneDrop(dt: number, forwardInput: number, strafeInput: number) {
    const isChute = this.matchStage === 'parachute';
    const horizSpeed = isChute ? 15.5 : 27.0;
    const descentRate = isChute ? 7.8 : 22.5;

    const mag = Math.hypot(forwardInput, strafeInput);
    const nf = mag > 1 ? forwardInput / mag : forwardInput;
    const ns = mag > 1 ? strafeInput / mag : strafeInput;

    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    const vx = (-sinY * nf + cosY * ns) * horizSpeed;
    const vz = (-cosY * nf - sinY * ns) * horizSpeed;

    this.playerX = Math.max(-HALF_WORLD + 24, Math.min(HALF_WORLD - 24, this.playerX + vx * dt));
    this.playerZ = Math.max(-HALF_WORLD + 24, Math.min(HALF_WORLD - 24, this.playerZ + vz * dt));

    const groundY = this.sampleHeight(this.playerX, this.playerZ);
    this.playerVy = -descentRate;
    this.playerY += this.playerVy * dt;

    const alt = this.playerY - groundY;
    if (!isChute && alt <= 34) {
      this.deployParachute();
    }

    if (this.playerY <= groundY + 0.08) {
      this.playerY = groundY;
      this.playerVy = 0;
      this.onGround = true;
      this.matchStage = 'combat';
      if (this.playerParachuteMesh) {
        this.playerParachuteMesh.visible = false;
      }
      _v1.set(this.playerX, this.playerY + 0.25, this.playerZ);
      this.spawnImpactParticles(_v1, 0xf59e0b);
      audioFX.playFootstep(this.detectTerrainSurface(this.playerX, this.playerZ, this.playerY), true, false);
      haptics.tacticalTap();
      this.callbacks.onToast('TOUCHDOWN! LOOT MAP GUNS & FIGHT FOR BOOYAH!');
      this.emitHudSnapshot();
    }

    if (this.playerMesh) {
      this.playerMesh.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerMesh.rotation.y = this.playerYaw + Math.PI;
      if (this.playerParachuteMesh) {
        this.playerParachuteMesh.visible = this.matchStage === 'parachute';
        this.playerParachuteMesh.rotation.z = -ns * 0.24;
        this.playerParachuteMesh.rotation.x = nf * 0.16;
      }
      const rig = this.playerMesh.userData as CharacterRigData;
      if (rig) {
        // Skydive spread-eagle vs upright harness parachute pose
        rig.bodyGroup.position.y = 0;
        rig.bodyGroup.rotation.set(this.matchStage === 'skydive' ? 1.15 : 0.08, 0, -ns * 0.18);
        rig.leftLeg.rotation.x = this.matchStage === 'skydive' ? -0.25 : 0.18;
        rig.rightLeg.rotation.x = this.matchStage === 'skydive' ? -0.25 : -0.18;
        rig.leftArm.rotation.set(this.matchStage === 'skydive' ? -0.4 : -2.6, -0.5, -0.55);
        rig.rightArm.rotation.set(this.matchStage === 'skydive' ? -0.4 : -2.6, 0.5, 0.55);
      }
    }
  }

  private updatePlayerOnFoot(dt: number, forwardInput: number, strafeInput: number) {
    const mobileAutoSprint =
      this.settings.autoSprint && this.mobileMoveY > 0.72 && Math.hypot(this.mobileMoveX, this.mobileMoveY) > 0.78;
    const sprinting =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || mobileAutoSprint || this.autoSprintLocked) &&
      forwardInput > 0.1;
    const heroSpeedBonus = this.selectedHero === 'cyber_frost' ? 1.1 : 1.0;
    let moveSpeed = (sprinting ? 12.2 : 7.8) * heroSpeedBonus;
    if (this.stance === 'CROUCH') moveSpeed *= 0.58;
    else if (this.stance === 'PRONE') moveSpeed *= 0.34;
    if (this.isAdsActive()) moveSpeed *= 0.65;

    const mag = Math.hypot(forwardInput, strafeInput);
    const nf = mag > 1 ? forwardInput / mag : forwardInput;
    const ns = mag > 1 ? strafeInput / mag : strafeInput;

    if (mag > 0.15) {
      this.activeEmoteId = null;
    }

    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    const vx = (-sinY * nf + cosY * ns) * moveSpeed;
    const vz = (-cosY * nf - sinY * ns) * moveSpeed;

    const next = this.resolveBuildingCollision(this.playerX + vx * dt, this.playerZ + vz * dt, 0.55);
    this.playerX = next.x;
    this.playerZ = next.z;

    const groundY = this.sampleHeight(this.playerX, this.playerZ);
    this.playerVy -= 21 * dt;
    this.playerY += this.playerVy * dt;
    if (this.playerY <= groundY) {
      this.playerY = groundY;
      this.playerVy = 0;
      this.onGround = true;
    }

    if (this.playerMesh) {
      this.playerMesh.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerMesh.rotation.y = this.playerYaw + Math.PI;
      const rig = this.playerMesh.userData as CharacterRigData;
      if (rig) {
        if (this.activeEmoteId) {
          this.activeEmoteElapsed += dt;
          applyEmotePose(rig, this.activeEmoteId, this.activeEmoteElapsed);
          if (this.activeEmoteElapsed >= this.activeEmoteDuration) {
            this.activeEmoteId = null;
            rig.bodyGroup.position.set(0, 0, 0);
            rig.bodyGroup.rotation.set(0, 0, 0);
          }
          if (rig.auraGroup) rig.auraGroup.rotation.z += dt * 1.8;
          return;
        }

        const speedMag = Math.hypot(vx, vz);
        const moving = speedMag > 0.35;
        if (moving) this.playerAnimTime += dt * (sprinting ? 12.5 : 8.5);
        const swing = moving ? Math.sin(this.playerAnimTime) * (sprinting ? 0.72 : 0.52) : 0;
        const bob = moving
          ? Math.abs(Math.sin(this.playerAnimTime)) * (sprinting ? 0.055 : 0.03)
          : Math.sin(this.elapsedTime * 2.2) * 0.012;

        // Terrain-Aware Footstep SFX synchronized with character stride cycle!
        const surface = this.detectTerrainSurface(this.playerX, this.playerZ, this.playerY);
        this.currentTerrainSurface = surface;
        if (moving && this.onGround) {
          const halfCycle = Math.floor(this.playerAnimTime / Math.PI);
          if (halfCycle !== this.lastFootstepHalfCycle) {
            this.lastFootstepHalfCycle = halfCycle;
            audioFX.playFootstep(surface, sprinting, this.stance !== 'STAND');
          }
        } else if (!moving) {
          this.lastFootstepHalfCycle = -1;
        }

        if (this.stance === 'CROUCH') {
          rig.leftLeg.rotation.x = -0.62 + swing * 0.55;
          rig.rightLeg.rotation.x = -0.62 - swing * 0.55;
          rig.leftKnee.rotation.x = 0.85 + Math.max(0, -swing) * 0.4;
          rig.rightKnee.rotation.x = 0.85 + Math.max(0, swing) * 0.4;
        } else {
          rig.leftLeg.rotation.x = swing;
          rig.rightLeg.rotation.x = -swing;
          rig.leftKnee.rotation.x = Math.max(0, -swing) * 0.85;
          rig.rightKnee.rotation.x = Math.max(0, swing) * 0.85;
        }

        const aimPitch = this.playerPitch * 0.65;
        const recoilKick = this.recoilOffset * 2.4;
        const reloadDip = this.reloadTimer > 0 ? Math.sin(this.reloadTimer * 6.5) * 0.38 : 0;
        const sprintTilt = sprinting && !this.isAdsActive() && this.reloadTimer <= 0 ? 0.24 : 0;
        const walkSway = moving ? Math.sin(this.playerAnimTime) * 0.05 : 0;
        const meleeSlash = this.meleeSwingTimer > 0 ? Math.sin((this.meleeSwingTimer / 0.28) * Math.PI) * 1.65 : 0;

        rig.rightArm.rotation.set(
          -0.62 + aimPitch - recoilKick * 0.45 + sprintTilt + reloadDip * 0.5 - meleeSlash,
          0.16 + walkSway - sprintTilt * 0.65 + meleeSlash * 0.55,
          -0.06
        );
        rig.rightElbow.rotation.set(-0.95 - recoilKick * 0.55 - reloadDip * 0.8 + meleeSlash * 0.5, 0, 0);

        rig.leftArm.rotation.set(
          -0.76 + aimPitch - recoilKick * 0.35 + sprintTilt * 0.8 + reloadDip * 1.1,
          -0.48 + walkSway * 0.7 - reloadDip * 0.3,
          -0.14
        );
        rig.leftElbow.rotation.set(-0.78 - recoilKick * 0.35 + reloadDip * 0.9, 0, 0);

        rig.torsoGroup.rotation.set(
          (sprinting ? 0.14 : this.stance === 'CROUCH' ? 0.18 : 0.03) + aimPitch * 0.22,
          (moving ? Math.sin(this.playerAnimTime) * 0.045 : 0) - meleeSlash * 0.25,
          0
        );
        rig.headGroup.rotation.set(aimPitch * 0.45, 0, 0);

        const baseY = this.stance === 'PRONE' ? -0.82 : this.stance === 'CROUCH' ? -0.32 : 0;
        rig.bodyGroup.position.y = baseY + bob;
        rig.bodyGroup.rotation.set(this.stance === 'PRONE' ? 1.35 : 0, 0, 0);
        if (rig.auraGroup) rig.auraGroup.rotation.z += dt * 1.8;
      }
    }
  }

  private detectTerrainSurface(x: number, z: number, y: number): TerrainSurface {
    // 1. Railway tracks & metal industrial platforms
    const railHit = findNearestRailSample(x, z);
    if (railHit && railHit.dist < 3.6) return 'metal';
    // Metal industrial districts (Factory & Coastal Sub Base)
    const factory = getMapDef('factory');
    const coastal = getMapDef('coastal_base');
    if (
      Math.hypot(x - factory.centerX, z - factory.centerZ) < 42 ||
      Math.hypot(x - coastal.centerX, z - coastal.centerZ) < 38
    ) {
      return 'metal';
    }
    // 2. Paved Highways & Urban Stone Courtyards
    if (isProceduralRoad(x, z)) return 'concrete';
    const clock = getMapDef('clock_tower');
    const peak = getMapDef('peak_manor');
    const depot = getMapDef('flooded_depot');
    if (
      Math.hypot(x - clock.centerX, z - clock.centerZ) < 40 ||
      Math.hypot(x - peak.centerX, z - peak.centerZ) < 36 ||
      Math.hypot(x - depot.centerX, z - depot.centerZ) < 34
    ) {
      return 'concrete';
    }
    // 3. Coastal beaches, riverbanks & desert canyon sand
    const canyon = getMapDef('shipwreck_canyon');
    if (
      y < 1.25 ||
      isInsideNadiRiver(x, z) ||
      Math.hypot(x - canyon.centerX, z - canyon.centerZ) < 55
    ) {
      return 'sand';
    }
    // 4. Default natural valley grass / jungle floor
    return 'grass';
  }

  private updateActiveVehicle(dt: number, throttle: number, steerInput: number) {
    const v = this.activeVehicle!;
    const mobility = v.cfg.mobility;
    const isFlying = mobility === 'air' || mobility === 'magic_air';
    const isWater = mobility === 'water';
    const isRain =
      this.weatherOverride === 'storm' || (this.weatherOverride === 'biome' && this.weatherCycleState === 'rain');

    // DRIVER-SEAT-ONLY CONTROL ENFORCEMENT:
    // Only the occupant seated in Seat 0 (DRIVER) can drive, steer, or climb.
    const isPlayerDriver = this.playerSeatIndex === 0;
    const hasSquadDriver = v.seats[0]?.occupant === 'squad';

    let effThrottle = 0;
    let effSteer = 0;
    if (isPlayerDriver) {
      effThrottle = throttle;
      effSteer = steerInput;
    } else if (hasSquadDriver) {
      // Allied squadmate in Driver seat cruises smoothly so player can shoot from passenger seat!
      effThrottle = v.id === 'train' ? 0.55 : 0.42;
      effSteer = v.onRail ? 0 : Math.sin(this.elapsedTime * 0.35) * 0.22;
    }

    // Rain reduces land-vehicle tire grip & adds subtle wet-road drift inertia
    const gripMult = !isFlying && !isWater && isRain ? 0.76 : 1.0;

    if (Math.abs(effThrottle) > 0.05) {
      v.speed += effThrottle * v.cfg.accel * (isRain && !isFlying ? 0.88 : 1.0) * dt;
    } else {
      v.speed *= Math.exp(-(isRain && !isFlying ? 1.55 : isFlying ? 1.25 : 2.6) * dt);
    }
    v.speed = Math.max(-v.cfg.maxSpeed * 0.45, Math.min(v.cfg.maxSpeed, v.speed));

    v.steer += (effSteer - v.steer) * (1 - Math.exp(-(isRain && !isFlying ? 6.2 : 10) * dt));

    // TRAIN RAILWAY TRACK ("TRAIN PATRI") GUIDANCE
    const prevX = v.x;
    const prevZ = v.z;
    let slopePitch = 0;
    let bodyRoll = v.steer * Math.min(1, Math.abs(v.speed) / 24) * 0.08;
    let climbRate = 0;

    if (v.id === 'train') {
      if (!v.onRail) {
        const nearestRail = findNearestRailSample(v.x, v.z);
        if (nearestRail && nearestRail.dist < 13) {
          v.onRail = true;
          v.railT = nearestRail.sample.t;
        }
      }
      if (v.onRail) {
        const railData = getRailwayTrack();
        if (railData) {
          const deltaT = (v.speed * dt) / Math.max(100, railData.totalLength);
          v.railT = ((v.railT + deltaT) % 1 + 1) % 1;
          const sample = sampleRailAtT(v.railT, (x, z) => this.sampleHeight(x, z));
          const ahead = sampleRailAtT(v.railT + 0.004, (x, z) => this.sampleHeight(x, z));
          if (sample && ahead) {
            v.x = sample.x;
            v.z = sample.z;
            v.y = sample.y;
            v.yaw = sample.yaw;
            slopePitch = Math.atan2(sample.y - ahead.y, Math.hypot(ahead.x - sample.x, ahead.z - sample.z) || 1);
            bodyRoll = 0;
          }
        }
      }
    }

    if (this.handbrakePulseTimer > 0) {
      this.handbrakePulseTimer = Math.max(0, this.handbrakePulseTimer - dt);
    }

    if (!(v.id === 'train' && v.onRail)) {
      const handbrakeHeld =
        isPlayerDriver &&
        !isFlying &&
        !isWater &&
        (this.keys.has('Space') || this.mobileHandbrake || this.handbrakePulseTimer > 0);
      const isDrifting = handbrakeHeld && Math.abs(v.speed) > 9.0 && Math.abs(effSteer) > 0.12;
      const driftTurnBoost = isDrifting ? 1.52 : 1.0;

      const turnRate =
        v.cfg.turn *
        gripMult *
        driftTurnBoost *
        (Math.abs(v.speed) > 0.8 || isFlying ? (v.speed >= -0.2 ? 1 : -1) : 0.28);
      v.yaw -= effSteer * turnRate * dt;

      if (isDrifting) {
        // Handbrake drift: increased rotation, controlled sideways slip & rear tire smoke!
        v.driftSlip += (effSteer * v.speed * 0.42 - v.driftSlip) * (1 - Math.exp(-5.5 * dt));
        v.speed *= Math.exp(-0.75 * dt);
        bodyRoll *= 1.35;
        this.driftSmokeAccum += dt;
        if (this.driftSmokeAccum >= 0.045) {
          this.driftSmokeAccum = 0;
          const sinY = Math.sin(v.yaw);
          const cosY = Math.cos(v.yaw);
          const rearX = v.x - sinY * 1.55;
          const rearZ = v.z - cosY * 1.55;
          _v1.set(rearX + cosY * 0.85, v.y + 0.28, rearZ - sinY * 0.85);
          this.spawnImpactParticles(_v1, 0xd1d5db);
          _v1.set(rearX - cosY * 0.85, v.y + 0.28, rearZ + sinY * 0.85);
          this.spawnImpactParticles(_v1, 0xe5e7eb);
        }
      } else if (!isFlying && !isWater && isRain && Math.abs(v.speed) > 8) {
        // Lateral drift slip on wet rain roads
        v.driftSlip += (effSteer * v.speed * 0.22 - v.driftSlip) * (1 - Math.exp(-3.2 * dt));
      } else {
        v.driftSlip *= Math.exp(-6 * dt);
      }

      // Flight altitude controls (only when Driver seat is active!)
      if (isFlying) {
        const ascend = isPlayerDriver && (this.keys.has('Space') || this.mobileAscend);
        const descend = isPlayerDriver && (this.keys.has('ShiftLeft') || this.mobileDescend);
        if (ascend) climbRate = 18;
        else if (descend) climbRate = -18;
        else if (v.id === 'airplane' && v.speed > 14 && v.altitude < 22) climbRate = 4.5;
        else if (mobility === 'magic_air' && v.altitude < 2.2) climbRate = 3.2;

        v.altitude = Math.max(mobility === 'magic_air' ? 0.9 : 0, Math.min(115, v.altitude + climbRate * dt));
      } else {
        v.altitude = 0;
      }

      const nx = v.x + (Math.sin(v.yaw) * v.speed + Math.cos(v.yaw) * v.driftSlip) * dt;
      const nz = v.z + (Math.cos(v.yaw) * v.speed - Math.sin(v.yaw) * v.driftSlip) * dt;

      let resolvedX = nx;
      let resolvedZ = nz;
      let wallImpactPen = 0;

      if (isFlying && v.altitude > 6) {
        const r = Math.hypot(nx, nz);
        const maxR = HALF_WORLD + 240;
        if (r > maxR) {
          resolvedX = (nx / r) * maxR;
          resolvedZ = (nz / r) * maxR;
        }
      } else if (isWater) {
        const nextH = this.sampleHeight(nx, nz);
        const onWater = nextH <= 0.65 || isInsideNadiRiver(nx, nz) || Math.hypot(nx, nz) > HALF_WORLD - 50;
        const r = Math.hypot(nx, nz);
        const maxR = HALF_WORLD + 230;
        if (!onWater && nextH > 1.8) {
          v.speed *= 0.65;
          resolvedX = v.x;
          resolvedZ = v.z;
        } else if (r > maxR) {
          resolvedX = (nx / r) * maxR;
          resolvedZ = (nz / r) * maxR;
        }
      } else {
        const resolved = this.resolveBuildingCollision(nx, nz, 1.9, false);
        resolvedX = resolved.x;
        resolvedZ = resolved.z;
        wallImpactPen = Math.hypot(resolvedX - nx, resolvedZ - nz);
      }

      if (wallImpactPen > 0.035 && Math.abs(v.speed) > 5.5) {
        const impactSpeed = Math.abs(v.speed);
        v.speed *= 0.42;
        if (this.vehicleCollisionCooldown <= 0) {
          this.vehicleCollisionCooldown = 0.28;
          this.cameraShake = Math.min(0.32, this.cameraShake + impactSpeed * 0.009);
          haptics.vehicleCollision(impactSpeed, false);
          audioFX.hit();
          _v1.set(
            resolvedX + Math.sin(v.yaw) * 2.0,
            this.sampleHeight(resolvedX, resolvedZ) + 0.9,
            resolvedZ + Math.cos(v.yaw) * 2.0
          );
          this.spawnImpactParticles(_v1, 0xfbbf24);
        }
      }

      v.x = resolvedX;
      v.z = resolvedZ;

      // Compute vertical height & pitch/roll per mobility class
      if (isWater) {
        const wave = Math.sin(this.elapsedTime * 3.1 + v.x * 0.08) * 0.14;
        v.y = -0.1 + wave;
        slopePitch = -Math.min(0.14, v.speed * 0.004) + Math.cos(this.elapsedTime * 2.4) * 0.03;
        bodyRoll = v.steer * 0.16;
      } else if (isFlying) {
        const groundH = Math.max(0.2, this.sampleHeight(v.x, v.z));
        const hoverBob = mobility === 'magic_air' ? Math.sin(this.elapsedTime * 4.2) * 0.18 : 0;
        v.y = groundH + v.altitude + hoverBob;
        slopePitch = -climbRate * 0.012 + (v.id === 'helicopter' ? v.speed * 0.005 : 0);
        bodyRoll = v.steer * (v.id === 'airplane' ? 0.38 : 0.24);
      } else {
        v.y = this.sampleHeight(v.x, v.z);
        const hFront = this.sampleHeight(v.x + Math.sin(v.yaw) * 1.8, v.z + Math.cos(v.yaw) * 1.8);
        const hBack = this.sampleHeight(v.x - Math.sin(v.yaw) * 1.8, v.z - Math.cos(v.yaw) * 1.8);
        slopePitch = Math.atan2(hBack - hFront, 3.6);
      }
    }

    // Continuous realistic sound synthesis for ALL 15 vehicles (engines, rotors, turbines, train chug + rail clack, magic hum)
    audioFX.updateVehicleEngine(v.id, Math.abs(v.speed), v.cfg.maxSpeed, dt, v.onRail);

    // Accumulate vehicle travel distance for Daily Mission ('Travel 5km in a vehicle')
    const movedDist = Math.hypot(v.x - prevX, v.z - prevZ);
    if (movedDist > 0.01) {
      this.vehicleDistanceAccum += movedDist;
      if (this.vehicleDistanceAccum >= 25) {
        const meters = Math.floor(this.vehicleDistanceAccum);
        this.vehicleDistanceAccum -= meters;
        this.callbacks.onMissionProgress?.('vehicle_meters', meters);
      }
    }

    // Vehicle-to-vehicle physical collision (when at similar altitude)
    for (let i = 0; i < this.vehicles.length; i++) {
      const other = this.vehicles[i];
      if (other === v) continue;
      if (Math.abs(v.altitude - other.altitude) > 4.5) continue;
      const dxv = v.x - other.x;
      const dzv = v.z - other.z;
      const distV = Math.hypot(dxv, dzv);
      const minSep = 3.5;
      if (distV > 0.01 && distV < minSep) {
        const push = (minSep - distV) * 0.55;
        const ux = dxv / distV;
        const uz = dzv / distV;
        if (!v.onRail) {
          v.x += ux * push;
          v.z += uz * push;
        }
        other.x -= ux * push * 0.65;
        other.z -= uz * push * 0.65;
        other.y = other.cfg.mobility === 'water' ? -0.15 : this.sampleHeight(other.x, other.z);
        other.mesh.position.set(other.x, other.y + other.altitude + 0.05, other.z);

        if (Math.abs(v.speed) > 4.5 && this.vehicleCollisionCooldown <= 0) {
          const impactSpeed = Math.abs(v.speed);
          this.vehicleCollisionCooldown = 0.3;
          this.cameraShake = Math.min(0.3, this.cameraShake + impactSpeed * 0.0085);
          haptics.vehicleCollision(impactSpeed, false);
          audioFX.hit();
          _v1.set((v.x + other.x) * 0.5, v.y + 0.95, (v.z + other.z) * 0.5);
          this.spawnImpactParticles(_v1, 0xfbbf24);
          if (!v.onRail) v.speed *= 0.45;
        }
      }
    }

    v.mesh.position.set(v.x, v.y + 0.05, v.z);
    v.mesh.rotation.set(slopePitch, v.yaw, bodyRoll, 'YXZ');
    this.animateVehicleRig(v.mesh, dt, v.speed * 0.25, v.specialActive || isFlying);

    const vRig = v.mesh.userData as VehicleRigData | undefined;
    if (vRig) {
      for (let i = 0; i < vRig.frontWheelPivots.length; i++) {
        vRig.frontWheelPivots[i].rotation.y = -v.steer * 0.42;
      }
      if (vRig.steeringWheel) {
        vRig.steeringWheel.rotation.z = v.steer * 0.85;
      }
    }

    // Helper to animate any seated occupant (Driver grips wheel; Passenger holds weapon & looks around)
    const poseSeatedRig = (mesh: THREE.Group, isDriverSeat: boolean, isPlayerMesh: boolean) => {
      const rig = mesh.userData as CharacterRigData | undefined;
      if (!rig) return;
      rig.bodyGroup.position.set(0, -0.58, 0);
      rig.bodyGroup.rotation.set(0, 0, 0);
      rig.leftLeg.rotation.set(-1.45, 0, 0);
      rig.rightLeg.rotation.set(-1.45, 0, 0);
      rig.leftKnee.rotation.set(1.38, 0, 0);
      rig.rightKnee.rotation.set(1.38, 0, 0);
      if (isDriverSeat) {
        rig.torsoGroup.rotation.set(-0.08, 0, -v.steer * 0.09);
        rig.headGroup.rotation.set(0, -v.steer * 0.26, 0);
        rig.leftArm.rotation.set(-0.98 + v.steer * 0.12, -0.24 + v.steer * 0.14, 0.08);
        rig.leftElbow.rotation.set(-0.42, 0, 0);
        rig.rightArm.rotation.set(-0.98 - v.steer * 0.12, 0.24 + v.steer * 0.14, -0.08);
        rig.rightElbow.rotation.set(-0.42, 0, 0);
      } else {
        // Passenger combat ready pose
        const aimP = isPlayerMesh ? this.playerPitch * 0.55 : 0;
        const recoilKick = isPlayerMesh ? this.recoilOffset * 2.2 : 0;
        rig.torsoGroup.rotation.set(aimP * 0.2, 0, -v.steer * 0.06);
        rig.headGroup.rotation.set(aimP * 0.4, Math.sin(this.elapsedTime * 1.2) * (isPlayerMesh ? 0 : 0.2), 0);
        rig.rightArm.rotation.set(-0.62 + aimP - recoilKick * 0.4, 0.16, -0.06);
        rig.rightElbow.rotation.set(-0.95 - recoilKick * 0.5, 0, 0);
        rig.leftArm.rotation.set(-0.76 + aimP - recoilKick * 0.3, -0.48, -0.14);
        rig.leftElbow.rotation.set(-0.78 - recoilKick * 0.3, 0, 0);
      }
      if (rig.auraGroup) rig.auraGroup.rotation.z += dt * 1.4;
    };

    if (this.playerMesh) {
      poseSeatedRig(this.playerMesh, isPlayerDriver, true);
    }
    for (let s = 0; s < v.seats.length; s++) {
      const slot = v.seats[s];
      if (slot.occupant === 'squad' && slot.mesh) {
        poseSeatedRig(slot.mesh, s === 0, false);
      }
    }

    this.playerX = v.x;
    this.playerY = v.y;
    this.playerZ = v.z;

    // Roadkill collision check when near ground level
    if (Math.abs(v.speed) > 9.5 && v.altitude < 3.2) {
      for (let i = 0; i < this.bots.length; i++) {
        const bot = this.bots[i];
        if (!bot.alive) continue;
        if (Math.hypot(bot.x - v.x, bot.z - v.z) < 2.9) {
          const speedAbs = Math.abs(v.speed);
          const dirSign = v.speed >= 0 ? 1 : -1;
          _v1.set(bot.x, bot.y + 1.1, bot.z);
          this.spawnImpactParticles(_v1, 0xf43f5e);
          this.cameraShake = 0.24;
          haptics.vehicleCollision(speedAbs, true);
          this.matchDamageDealt += Math.max(25, Math.round(bot.hp));
          this.eliminateBotByPlayer(
            bot,
            v.cfg.name,
            false,
            'vehicle',
            Math.sin(v.yaw) * speedAbs * dirSign + (Math.random() - 0.5) * 4.5,
            Math.min(5.2, speedAbs * 0.24),
            Math.cos(v.yaw) * speedAbs * dirSign + (Math.random() - 0.5) * 4.5
          );
          if (this.phase === 'ended') return;
        }
      }
    }
  }

  private applyPlayerDamage(
    rawDmg: number,
    isHeadshot: boolean,
    cause: RagdollCause,
    impX: number,
    impZ: number,
    attacker?: { id: number | null; name: string; heroId: HeroId; weaponName: string }
  ) {
    // No damage during 15s Staging Lobby or while skydiving/parachuting
    if (this.matchStage !== 'combat') return;

    if (attacker) {
      this.lastAttacker = {
        id: attacker.id,
        name: attacker.name,
        heroId: attacker.heroId,
        weaponName: attacker.weaponName,
        cause,
        isHeadshot,
      };
    }
    this.killcamHitFlag = true;

    const heroDmgMult = this.selectedHero === 'blue_phantom' ? 0.88 : 1.0;
    const helm = getHelmetById(this.wardrobe.helmetId);
    const armorDef = getArmorById(this.wardrobe.armorId);
    const vehMult = this.activeVehicle ? 0.42 : 1.0;

    let dmg = rawDmg * heroDmgMult * vehMult;
    if (isHeadshot) {
      dmg *= 1 - helm.headshotReduction;
    }

    if (this.armorHp > 0 && cause !== 'zone') {
      const absorb = Math.min(this.armorHp, dmg * armorDef.damageReduction);
      this.armorHp = Math.max(0, this.armorHp - absorb);
      dmg = Math.max(1, dmg - absorb);
    }

    const finalDmg = Math.round(dmg);
    this.hp = Math.max(0, this.hp - finalDmg);
    this.damageFlash = 0.72;
    this.cameraShake = Math.min(0.24, this.cameraShake + 0.075);
    haptics.damageTaken(finalDmg, this.hp <= 0);
    if (this.hp <= 0) {
      this.triggerPlayerElimination(isHeadshot ? 'headshot' : cause, impX, impZ);
    }
  }

  private updateBots(dt: number) {
    const combatLive = this.matchStage === 'combat';

    // Dynamic Weather impacts bot sight range!
    const activeWeather: DynamicWeatherState =
      this.weatherOverride === 'storm'
        ? 'rain'
        : this.weatherOverride === 'clear'
          ? 'clear'
          : this.weatherCycleState;
    const detectRange = activeWeather === 'fog' ? 44 : activeWeather === 'rain' ? 58 : 76;

    // Track nearest 24 alive bots for LOD mesh pool
    const visibleCandidates: Array<{ bot: BotEntity; dist: number; windup: boolean }> = [];

    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot.alive) continue;

      // Skydiving / Parachuting bots descend smoothly from the Transport Plane!
      if (bot.airborne) {
        const groundY = bot.dropTargetY ?? this.sampleHeight(bot.x, bot.z);
        const alt = bot.y - groundY;
        if (!bot.parachuteOpen && alt <= 44) {
          bot.parachuteOpen = true;
        }
        const fallSpeed = bot.parachuteOpen ? 8.2 : 21.0;
        bot.y -= fallSpeed * dt;
        // Slight horizontal glide toward patrol zone
        const gdx = bot.patrolX - bot.x;
        const gdz = bot.patrolZ - bot.z;
        const gd = Math.hypot(gdx, gdz) || 1;
        const glideSpeed = bot.parachuteOpen ? 5.5 : 10.5;
        bot.x += (gdx / gd) * glideSpeed * dt;
        bot.z += (gdz / gd) * glideSpeed * dt;
        bot.yaw = Math.atan2(gdx, gdz);
        if (bot.y <= groundY) {
          bot.y = groundY;
          bot.airborne = false;
          bot.parachuteOpen = false;
        }
        const distToPlayer = Math.hypot(this.playerX - bot.x, this.playerZ - bot.z);
        if (distToPlayer < 260) {
          visibleCandidates.push({ bot, dist: distToPlayer, windup: false });
        }
        continue;
      }

      if (bot.glooCooldown > 0) bot.glooCooldown = Math.max(0, bot.glooCooldown - dt);

      // Safe zone damage to distant bots so BR 100 naturally converges (only when combat is live)
      const botDistFromCenter = Math.hypot(bot.x, bot.z);
      if (combatLive && this.gameMode !== 'OPENWORLD' && botDistFromCenter > this.zoneRadius + 6) {
        bot.hp -= dt * 3.2;
        if (bot.hp <= 0) {
          bot.alive = false;
          this.callbacks.onKillFeed({
            id: this.killFeedSeq++,
            killer: 'SAFE ZONE',
            victim: bot.name,
            weapon: 'STORM',
            headshot: false,
          });
          if (this.getAliveCount() <= 1) {
            this.finishMatch(true);
            return;
          }
          continue;
        }
      }

      const dx = this.playerX - bot.x;
      const dz = this.playerZ - bot.z;
      const distToPlayer = Math.hypot(dx, dz);

      // Intelligent Bot Self-Heal when low HP
      if (combatLive && bot.hp < 40 && bot.medkits > 0) {
        bot.tacticalState = 'heal';
        bot.crouching = true;
        bot.healTimer += dt;
        if (bot.healTimer >= 2.2) {
          bot.healTimer = 0;
          bot.medkits--;
          bot.hp = Math.min(bot.maxHp, bot.hp + 45);
          bot.tacticalState = 'roam';
          bot.crouching = false;
        }
      }

      // Live Bot-vs-Bot Skirmishes across the 1.28km Mega-Island (only once stage combat starts!)
      if (combatLive && this.gameMode !== 'OPENWORLD' && distToPlayer > 55) {
        bot.botCombatTimer -= dt;
        if (bot.botCombatTimer <= 0) {
          bot.botCombatTimer = 6 + Math.random() * 11;
          const rival = this.bots[(i + 7 + Math.floor(Math.random() * 13)) % this.bots.length];
          if (rival && rival !== bot && rival.alive && !rival.airborne && Math.hypot(rival.x - bot.x, rival.z - bot.z) < 95) {
            const dmg = 28 + Math.random() * 34;
            rival.hp -= dmg;
            if (rival.hp <= 0) {
              rival.alive = false;
              this.callbacks.onKillFeed({
                id: this.killFeedSeq++,
                killer: bot.name,
                victim: rival.name,
                weapon: bot.weaponDef.name,
                headshot: Math.random() < 0.25,
              });
              if (this.getAliveCount() <= 1) {
                this.finishMatch(true);
                return;
              }
            }
          }
        }
      }

      let targetX = bot.patrolX;
      let targetZ = bot.patrolZ;
      let showingWindup = false;

      if (combatLive && this.gameMode !== 'OPENWORLD' && botDistFromCenter > this.zoneRadius - 18) {
        bot.tacticalState = 'rotate';
        bot.crouching = false;
        targetX = (Math.random() - 0.5) * 40;
        targetZ = (Math.random() - 0.5) * 40;
      } else if (bot.tacticalState === 'heal') {
        targetX = bot.x;
        targetZ = bot.z;
      } else if (combatLive && distToPlayer < detectRange && (!this.activeVehicle || this.activeVehicle.altitude < 22)) {
        bot.tacticalState = 'engage';
        const angleToPlayer = Math.atan2(dx, dz);
        bot.yaw = angleToPlayer;

        if (Math.random() < dt * 0.45) bot.strafeSign *= -1;
        const strafeAngle = angleToPlayer + (Math.PI / 2) * bot.strafeSign;
        const approach = distToPlayer > 34 ? 0.45 : distToPlayer < 14 ? -0.4 : 0;
        targetX = bot.x + (Math.sin(strafeAngle) + Math.sin(angleToPlayer) * approach) * 6.5;
        targetZ = bot.z + (Math.cos(strafeAngle) + Math.cos(angleToPlayer) * approach) * 6.5;
        bot.crouching = distToPlayer > 26 && bot.fireCooldown < 0.55;

        bot.fireCooldown -= dt;
        if (bot.fireCooldown <= 0.42 && bot.fireCooldown > 0) {
          bot.windupTimer += dt;
          showingWindup = true;
        }

        if (bot.fireCooldown <= 0) {
          bot.fireCooldown = 1.25 + Math.random() * 1.15;
          if (!this.lastAttacker || this.lastAttacker.id === bot.id) {
            this.lastAttacker = {
              id: bot.id,
              name: bot.name,
              heroId: bot.heroId,
              weaponName: bot.weaponDef.name,
              cause: 'bullet',
              isHeadshot: false,
            };
          }
          if (this.lastAttacker.id === bot.id) {
            this.killcamFiredFlag = true;
          }
          _v1.set(bot.x, bot.y + (bot.crouching ? 1.05 : 1.4), bot.z);
          _v2.set(
            this.playerX + (Math.random() - 0.5) * 2.1,
            this.playerY + 1.15,
            this.playerZ + (Math.random() - 0.5) * 2.1
          );
          this.spawnTracer(_v1, _v2, 0xf97316);

          let blockedByGloo = false;
          for (let g = 0; g < this.glooWallsList.length; g++) {
            const gw = this.glooWallsList[g];
            const dPlayerG = Math.hypot(this.playerX - gw.x, this.playerZ - gw.z);
            const dBotG = Math.hypot(bot.x - gw.x, bot.z - gw.z);
            if (dPlayerG < 6.5 && dBotG < distToPlayer) {
              blockedByGloo = true;
              gw.hp -= 16;
              break;
            }
          }

          if (!blockedByGloo) {
            const fogPenalty = activeWeather === 'fog' ? 0.68 : activeWeather === 'rain' ? 0.84 : 1.0;
            const hitChance = Math.max(0.1, (0.56 - distToPlayer / 115) * fogPenalty);
            if (Math.random() < hitChance) {
              const bLen = Math.hypot(dx, dz) || 1;
              const isHs = Math.random() < 0.16;
              this.applyPlayerDamage(
                7 + Math.random() * 6,
                isHs,
                'bullet',
                (dx / bLen) * 5.5,
                (dz / bLen) * 5.5,
                {
                  id: bot.id,
                  name: bot.name,
                  heroId: bot.heroId,
                  weaponName: bot.weaponDef.name,
                }
              );
              if (this.playerEliminated) return;
            }
          }
        }
      } else {
        bot.tacticalState = 'roam';
        bot.crouching = false;
        if (Math.hypot(bot.patrolX - bot.x, bot.patrolZ - bot.z) < 8) {
          if (this.matchStage === 'staging') {
            const mapDef = getMapDef(this.worldConfig.mapId);
            bot.patrolX = mapDef.spawnX + (Math.random() - 0.5) * 32;
            bot.patrolZ = mapDef.spawnZ + (Math.random() - 0.5) * 32;
          } else {
            const roamSpan = this.gameMode === 'OPENWORLD' ? WORLD_SIZE - 160 : Math.max(120, this.zoneRadius * 1.4);
            bot.patrolX = (Math.random() - 0.5) * roamSpan;
            bot.patrolZ = (Math.random() - 0.5) * roamSpan;
          }
        }
      }

      const mdx = targetX - bot.x;
      const mdz = targetZ - bot.z;
      const md = Math.hypot(mdx, mdz);
      if (md > 0.5) {
        const speed = bot.tacticalState === 'rotate' ? 6.2 : bot.tacticalState === 'engage' ? 4.6 : 5.3;
        const resolved = this.resolveBuildingCollision(
          bot.x + (mdx / md) * speed * dt,
          bot.z + (mdz / md) * speed * dt,
          0.55
        );
        bot.x = resolved.x;
        bot.z = resolved.z;
        if (bot.tacticalState !== 'engage') {
          bot.yaw = Math.atan2(mdx, mdz);
        }
      }

      bot.y = this.sampleHeight(bot.x, bot.z);
      bot.animTime += dt * (bot.tacticalState === 'heal' ? 2.5 : 7.5);

      if (distToPlayer < 220) {
        visibleCandidates.push({ bot, dist: distToPlayer, windup: showingWindup });
      }
    }

    // Bind the 24 pooled 3D character meshes to the nearest 24 alive bots!
    visibleCandidates.sort((a, b) => a.dist - b.dist);
    const poolSize = this.botMeshPool.length;
    for (let s = 0; s < poolSize; s++) {
      const slot = this.botMeshPool[s];
      if (s < visibleCandidates.length) {
        const { bot, windup } = visibleCandidates[s];
        slot.assignedBotId = bot.id;
        slot.mesh.visible = true;
        slot.mesh.position.set(bot.x, bot.y, bot.z);
        slot.mesh.rotation.y = bot.yaw;
        slot.parachuteMesh.visible = Boolean(bot.airborne && bot.parachuteOpen);

        if (windup && !bot.airborne) {
          slot.telegraphRing.visible = true;
          (slot.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0.72;
          const sc = 1 + Math.sin(this.elapsedTime * 18) * 0.14;
          slot.telegraphRing.scale.set(sc, sc, 1);
        } else {
          slot.telegraphRing.visible = false;
        }

        const rig = slot.mesh.userData as CharacterRigData;
        if (rig) {
          if (bot.airborne) {
            rig.bodyGroup.position.y = 0;
            rig.bodyGroup.rotation.set(bot.parachuteOpen ? 0.08 : 1.05, 0, 0);
            rig.leftLeg.rotation.x = bot.parachuteOpen ? 0.15 : -0.25;
            rig.rightLeg.rotation.x = bot.parachuteOpen ? -0.15 : -0.25;
            rig.leftArm.rotation.set(bot.parachuteOpen ? -2.5 : -0.4, -0.4, -0.5);
            rig.rightArm.rotation.set(bot.parachuteOpen ? -2.5 : -0.4, 0.4, 0.5);
          } else {
            const sw = bot.tacticalState === 'heal' ? 0 : Math.sin(bot.animTime) * 0.5;
            rig.bodyGroup.position.y = bot.crouching ? -0.32 : 0;
            rig.bodyGroup.rotation.set(0, 0, 0);
            if (bot.crouching) {
              rig.leftLeg.rotation.x = -0.62 + sw * 0.4;
              rig.rightLeg.rotation.x = -0.62 - sw * 0.4;
              rig.leftKnee.rotation.x = 0.85;
              rig.rightKnee.rotation.x = 0.85;
            } else {
              rig.leftLeg.rotation.x = sw;
              rig.rightLeg.rotation.x = -sw;
              rig.leftKnee.rotation.x = Math.max(0, -sw) * 0.7;
              rig.rightKnee.rotation.x = Math.max(0, sw) * 0.7;
            }
            rig.rightArm.rotation.set(-0.62, 0.14, -0.05);
            rig.rightElbow.rotation.set(-0.95, 0, 0);
            rig.leftArm.rotation.set(-0.74, -0.45, -0.14);
            rig.leftElbow.rotation.set(-0.78, 0, 0);
          }
        }
      } else {
        slot.assignedBotId = null;
        slot.mesh.visible = false;
        slot.telegraphRing.visible = false;
        slot.parachuteMesh.visible = false;
      }
    }
  }

  private updateSafeZone(dt: number) {
    if (this.gameMode === 'OPENWORLD' || this.matchStage !== 'combat') return;
    if (this.zonePausedTimer > 0) {
      this.zonePausedTimer = Math.max(0, this.zonePausedTimer - dt);
    } else if (this.zoneRadius > this.zoneTargetRadius) {
      const shrinkRate = this.gameMode === 'BLITZ' ? 1.85 : 1.15;
      this.zoneRadius = Math.max(this.zoneTargetRadius, this.zoneRadius - shrinkRate * dt);
      this.zoneTimer = Math.max(0, this.zoneTimer - dt);
    }
    if (this.zoneRingMesh) {
      this.zoneRingMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);
    }

    const playerDist = Math.hypot(this.playerX, this.playerZ);
    if (playerDist > this.zoneRadius) {
      this.outsideZoneDmgAccum += dt;
      if (this.outsideZoneDmgAccum >= 1.0) {
        this.outsideZoneDmgAccum = 0;
        this.applyPlayerDamage(4, false, 'zone', 0, 0, {
          id: null,
          name: 'RADIATION STORM',
          heroId: 'vanguard_recon',
          weaponName: 'SAFE ZONE PULSE',
        });
      }
    }
  }

  private updateFx(dt: number) {
    for (let i = 0; i < this.tracers.length; i++) {
      const t = this.tracers[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        t.line.visible = false;
      } else {
        t.mat.opacity = t.life / t.maxLife;
      }
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
      } else {
        p.vy -= 14 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
      }
    }
  }

  private checkLandmarkSector() {
    let found = 'MEGA-ISLAND HIGHWAY';
    let lore = 'Open highway connecting all 9 battleground districts.';

    if (Math.hypot(this.playerX, this.playerZ) > HALF_WORLD - 32) {
      found = 'SAMUNDAR OCEAN';
      lore = 'Deep turquoise coastal waters surrounding the mega-island.';
    } else if (isInsideNadiRiver(this.playerX, this.playerZ)) {
      found = 'NADI RIVER';
      lore = 'Winding tropical river cutting straight through the heart of the island.';
    } else if (Math.hypot(this.playerX - 185, this.playerZ - 165) < 115) {
      found = 'AMAZON JUNGLE';
      lore = 'Dense tropical rainforest inhabited by tigers, elephants, and deer.';
    } else if (Math.hypot(this.playerX + 185, this.playerZ - 165) < 105) {
      found = 'KHET FARMLAND';
      lore = 'Golden Chhattisgarh wheat & paddy fields ready for harvesting.';
    } else {
      for (let m = 0; m < GAME_MAPS.length; m++) {
        const distObj = GAME_MAPS[m];
        if (Math.hypot(this.playerX - distObj.centerX, this.playerZ - distObj.centerZ) < 115) {
          found = distObj.name;
          lore = distObj.description;
          for (let i = 0; i < distObj.landmarks.length; i++) {
            const lm = distObj.landmarks[i];
            if (Math.hypot(this.playerX - lm.x, this.playerZ - lm.z) < 32) {
              found = `${distObj.name} • ${lm.name}`;
              lore = lm.loreTag;
              break;
            }
          }
          break;
        }
      }
    }

    if (found !== this.currentSector) {
      this.currentSector = found;
      this.recordMatchEvent('sector', `ENTERED ${found}`, lore);
      this.callbacks.onSectorEnter(found, lore);
    }
  }

  private evaluateFlybyCamera(rawT: number, snap: boolean, dt = 0.016) {
    const t = Math.max(0, Math.min(1, rawT));
    const smoothstep = (x: number) => {
      const c = Math.max(0, Math.min(1, x));
      return c * c * (3 - 2 * c);
    };

    const mapDef = getMapDef(this.worldConfig.mapId);
    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    // Hero forward direction is (-sinY, 0, -cosY), right shoulder is (cosY, 0, -sinY)
    const eyeH = 1.72;
    const gpDist = 4.1;
    const gpShoulder = 0.78;
    const effPitch = this.playerPitch;
    const gpCamX = this.playerX + sinY * gpDist * Math.cos(effPitch) + cosY * gpShoulder;
    const gpCamZ = this.playerZ + cosY * gpDist * Math.cos(effPitch) - sinY * gpShoulder;
    const gpCamY = Math.max(
      this.sampleHeight(gpCamX, gpCamZ) + 0.5,
      this.playerY + eyeH + Math.sin(effPitch) * gpDist
    );
    const gpLookX = this.playerX - sinY * 26 + cosY * gpShoulder * 0.4;
    const gpLookY = this.playerY + eyeH - Math.sin(effPitch) * 26;
    const gpLookZ = this.playerZ - cosY * 26 - sinY * gpShoulder * 0.4;

    // Shared Act 1 -> Act 2 boundary (wide aerial establishing sweep -> dramatic low-angle hero showcase)
    const mapCenterY = this.sampleHeight(mapDef.centerX, mapDef.centerZ);
    const aerialEndAngle = this.playerYaw - 0.55;
    const heroFrontStartX = this.playerX - Math.sin(this.playerYaw - 0.78) * 5.2;
    const heroFrontStartZ = this.playerZ - Math.cos(this.playerYaw - 0.78) * 5.2;
    const heroFrontStartY = this.playerY + 1.95;

    const heroFrontEndX = this.playerX - Math.sin(this.playerYaw + 0.68) * 3.45;
    const heroFrontEndZ = this.playerZ - Math.cos(this.playerYaw + 0.68) * 3.45;
    const heroFrontEndY = this.playerY + 1.55;

    let targetFov = this.settings.fov;

    if (t < 0.44) {
      // ACT 1 (0.0s - 2.2s): Wide aerial establishing sweep over the selected map district & landmarks
      const u = smoothstep(t / 0.44);
      const sweepAngle = aerialEndAngle - 1.05 * (1 - u);
      const radius = 56 * (1 - u) + 12 * u;
      const anchorX = mapDef.centerX * (1 - u) + this.playerX * u;
      const anchorZ = mapDef.centerZ * (1 - u) + this.playerZ * u;
      const cx = anchorX + Math.sin(sweepAngle) * radius;
      const cz = anchorZ + Math.cos(sweepAngle) * radius;
      const rawCy = (mapCenterY + 34) * (1 - u) + (this.playerY + 7.5) * u;
      const cy = Math.max(this.sampleHeight(cx, cz) + 2.2, rawCy);

      _camTarget.set(cx, cy, cz);
      _camLook.set(
        mapDef.centerX * (1 - u * 0.78) + this.playerX * (u * 0.78),
        (mapCenterY + 5.5) * (1 - u * 0.78) + (this.playerY + 1.55) * (u * 0.78),
        mapDef.centerZ * (1 - u * 0.78) + this.playerZ * (u * 0.78)
      );
      targetFov = this.settings.fov + 12 * (1 - u * 0.65);
    } else if (t < 0.78) {
      // ACT 2 (2.2s - 3.9s): Dramatic low-angle hero showcase orbit across front of the selected hero
      const u = smoothstep((t - 0.44) / 0.34);
      const arcAngle = this.playerYaw - 0.78 + u * 1.46;
      const orbitDist = 5.2 * (1 - u) + 3.45 * u;
      const cx = this.playerX - Math.sin(arcAngle) * orbitDist;
      const cz = this.playerZ - Math.cos(arcAngle) * orbitDist;
      const rawCy = heroFrontStartY * (1 - u) + heroFrontEndY * u - Math.sin(u * Math.PI) * 0.25;
      const cy = Math.max(this.sampleHeight(cx, cz) + 1.15, rawCy);

      _camTarget.set(cx, cy, cz);
      _camLook.set(this.playerX, this.playerY + 1.42 + u * 0.14, this.playerZ);
      targetFov = this.settings.fov - 6 * Math.sin(u * Math.PI * 0.85);
    } else {
      // ACT 3 (3.9s - 5.0s): Seamless pull-in behind right shoulder directly into exact gameplay camera
      const u = smoothstep((t - 0.78) / 0.22);
      const cx = heroFrontEndX * (1 - u) + gpCamX * u + Math.sin(u * Math.PI) * cosY * 2.1;
      const cz = heroFrontEndZ * (1 - u) + gpCamZ * u - Math.sin(u * Math.PI) * sinY * 2.1;
      const rawCy = heroFrontEndY * (1 - u) + gpCamY * u + Math.sin(u * Math.PI) * 0.55;
      const cy = Math.max(this.sampleHeight(cx, cz) + 0.65, rawCy);

      _camTarget.set(cx, cy, cz);
      _camLook.set(
        this.playerX * (1 - u) + gpLookX * u,
        (this.playerY + 1.56) * (1 - u) + gpLookY * u,
        this.playerZ * (1 - u) + gpLookZ * u
      );
      targetFov = (this.settings.fov - 3) * (1 - u) + this.settings.fov * u;
    }

    if (snap) {
      this.camera.position.copy(_camTarget);
      if (Math.abs(targetFov - this.camera.fov) > 0.002) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
    } else {
      const posDamp = 1 - Math.exp(-7.5 * dt);
      this.camera.position.lerp(_camTarget, posDamp);
      const nextFov = this.camera.fov + (targetFov - this.camera.fov) * (1 - Math.exp(-8 * dt));
      if (Math.abs(nextFov - this.camera.fov) > 0.002) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
    }
    this.camera.lookAt(_camLook);

    this.updateSunShadowRig(this.playerX, this.playerY, this.playerZ);
  }

  private updateGameplayCamera(dt: number) {
    if (this.matchStage === 'flyby') {
      this.evaluateFlybyCamera(Math.min(1, this.flybyElapsed / this.flybyDuration), false, dt);
      return;
    }

    const ads = this.isAdsActive();
    const effectiveScope: ScopeZoom = ads
      ? this.scopeZoom > 1
        ? this.scopeZoom
        : this.activeWeapons[this.weaponIdx].category === 'SNIPER'
          ? 8
          : 1
      : 1;
    const speedFovBoost =
      this.activeVehicle && !ads ? Math.min(16, Math.abs(this.activeVehicle.speed) * 0.32) : 0;

    let targetFov = this.settings.fov;
    if (this.matchStage === 'skydive' || this.matchStage === 'parachute') {
      targetFov = this.settings.fov + (this.matchStage === 'skydive' ? 16 : 10);
    } else if (ads) {
      if (effectiveScope === 8) targetFov = 10;
      else if (effectiveScope === 4) targetFov = 19;
      else if (effectiveScope === 2) targetFov = 34;
      else targetFov = Math.max(38, this.settings.fov - 14);
    } else if (this.activeVehicle) {
      targetFov =
        (this.vehicleCamMode === 'hood' ? this.settings.fov + 4 : this.settings.fov + 8) + speedFovBoost;
    }

    const damp = 1 - Math.exp(-13 * dt);
    const nextFov = this.camera.fov + (targetFov - this.camera.fov) * damp;
    if (Math.abs(nextFov - this.camera.fov) > 0.002) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    const shakeX = (Math.random() - 0.5) * this.cameraShake;
    const shakeY = (Math.random() - 0.5) * this.cameraShake;

    if (this.matchStage === 'skydive' || this.matchStage === 'parachute') {
      const sinY = Math.sin(this.playerYaw);
      const cosY = Math.cos(this.playerYaw);
      const dropDist = this.matchStage === 'parachute' ? 8.2 : 6.4;
      const dropLift = this.matchStage === 'parachute' ? 4.8 : 4.2;
      _camTarget.set(
        this.playerX + sinY * dropDist + shakeX,
        this.playerY + dropLift + shakeY,
        this.playerZ + cosY * dropDist
      );
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-9 * dt));
      _camLook.set(this.playerX - sinY * 10, this.playerY - 6, this.playerZ - cosY * 10);
      this.camera.lookAt(_camLook);
      this.updateSunShadowRig(this.playerX, this.playerY, this.playerZ);
      return;
    }

    if (this.activeVehicle) {
      const v = this.activeVehicle;

      // Passenger ADS Weapon Scope View from the vehicle window
      if (this.playerSeatIndex > 0 && ads) {
        const seatWorld = _v4.set(0, 1.35, 0);
        if (this.playerMesh) {
          this.playerMesh.getWorldPosition(seatWorld);
          seatWorld.y += 1.05;
        } else {
          seatWorld.set(v.x, v.y + 1.8, v.z);
        }
        const effPitch = this.playerPitch - this.recoilOffset;
        const sinY = Math.sin(this.playerYaw);
        const cosY = Math.cos(this.playerYaw);
        const eyeDist = effectiveScope >= 4 ? 0.15 : 0.75;
        _camTarget.set(
          seatWorld.x + sinY * eyeDist + shakeX,
          seatWorld.y + Math.sin(effPitch) * eyeDist + shakeY,
          seatWorld.z + cosY * eyeDist
        );
        this.camera.position.lerp(_camTarget, 1 - Math.exp(-22 * dt));
        _camLook.set(
          seatWorld.x - sinY * 32,
          seatWorld.y - Math.sin(effPitch) * 32,
          seatWorld.z - cosY * 32
        );
        this.camera.lookAt(_camLook);
      } else if (this.vehicleCamMode === 'hood') {
        // First-Person Cab / Hood Cockpit Camera with free look-around
        const seat = this.getVehicleSeatLocalPos(v, this.playerSeatIndex);
        const sinV = Math.sin(v.yaw);
        const cosV = Math.cos(v.yaw);
        const cabX = v.x + cosV * seat.x + sinV * (seat.z + 0.55);
        const cabY = v.y + seat.y + 1.15;
        const cabZ = v.z - sinV * seat.x + cosV * (seat.z + 0.55);
        const lookYaw = v.yaw + this.vehicleCamYawOffset;
        _camTarget.set(cabX + shakeX * 0.5, cabY + shakeY * 0.5, cabZ);
        this.camera.position.lerp(_camTarget, 1 - Math.exp(-20 * dt));
        _camLook.set(
          cabX + Math.sin(lookYaw) * 24,
          cabY - Math.sin(this.vehicleCamPitch) * 14,
          cabZ + Math.cos(lookYaw) * 24
        );
        this.camera.lookAt(_camLook);
      } else {
        // CHASE (with auto-recenter) or FREE 360° ORBIT camera
        if (this.vehicleCamMode === 'chase') {
          if (this.vehicleCamManualTimer > 0) {
            this.vehicleCamManualTimer = Math.max(0, this.vehicleCamManualTimer - dt);
          } else if (Math.abs(v.speed) > 2) {
            this.vehicleCamYawOffset *= Math.exp(-2.8 * dt);
            this.vehicleCamPitch += (0.16 - this.vehicleCamPitch) * (1 - Math.exp(-2.5 * dt));
          }
        }

        const baseDist =
          v.id === 'train' || v.id === 'airplane' || v.id === 'helicopter'
            ? 15.2
            : v.id === 'bus' || v.id === 'boat'
              ? 11.4
              : 8.4;
        const camYaw = v.yaw + this.vehicleCamYawOffset;
        const camPitch = Math.max(-0.18, Math.min(0.68, this.vehicleCamPitch));
        const horizDist = baseDist * Math.cos(camPitch);
        const camX = v.x - Math.sin(camYaw) * horizDist;
        const camZ = v.z - Math.cos(camYaw) * horizDist;
        const minTerrainY = this.sampleHeight(camX, camZ) + 0.9;
        const camY = Math.max(minTerrainY, v.y + 2.4 + Math.sin(camPitch) * baseDist);

        _camTarget.set(camX + shakeX, camY + shakeY, camZ);
        this.camera.position.lerp(_camTarget, 1 - Math.exp(-9.5 * dt));
        _camLook.set(
          v.x + Math.sin(camYaw) * 6.5,
          v.y + 1.75,
          v.z + Math.cos(camYaw) * 6.5
        );
        this.camera.lookAt(_camLook);
      }
    } else {
      const eyeH = this.stance === 'PRONE' ? 0.65 : this.stance === 'CROUCH' ? 1.25 : 1.72;
      const isMagnified = ads && effectiveScope >= 2;
      const dist = effectiveScope >= 4 ? 0.22 : isMagnified ? 0.45 : ads ? 1.85 : 4.1;
      const shoulder = effectiveScope >= 4 ? 0 : isMagnified ? 0.14 : ads ? 0.55 : 0.78;
      const effPitch = this.playerPitch - this.recoilOffset;

      const sinY = Math.sin(this.playerYaw);
      const cosY = Math.cos(this.playerYaw);
      const camX = this.playerX + sinY * dist * Math.cos(effPitch) + cosY * shoulder;
      const camZ = this.playerZ + cosY * dist * Math.cos(effPitch) - sinY * shoulder;
      const camY = Math.max(
        this.sampleHeight(camX, camZ) + 0.5,
        this.playerY + eyeH + Math.sin(effPitch) * dist
      );

      _camTarget.set(camX + shakeX, camY + shakeY, camZ);
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-18 * dt));

      _camLook.set(
        this.playerX - sinY * 26 + cosY * shoulder * 0.4,
        this.playerY + eyeH - Math.sin(effPitch) * 26,
        this.playerZ - cosY * 26 - sinY * shoulder * 0.4
      );
      this.camera.lookAt(_camLook);
    }

    this.updateSunShadowRig(this.playerX, this.playerY, this.playerZ);
  }

  private finishMatch(victory: boolean) {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    audioFX.stopVehicleEngine();
    this.muzzleLight.intensity = 0;
    this.keys.clear();
    this.mouseFireDown = false;
    this.mouseAdsDown = false;
    this.mobileAscend = false;
    this.mobileDescend = false;
    this.exitCanvasPointerLock();
    if (victory) audioFX.booyah();

    const durationSec = Math.max(1, Math.round((performance.now() - this.matchStartTime) / 1000));
    const xpEarned = (victory ? 160 : 40) + this.kills * 28;
    const goldEarned = (victory ? 420 : 95) + this.kills * 50;

    this.recordMatchEvent(
      'outcome',
      victory ? 'BOOYAH VICTORY' : 'OPERATOR ELIMINATED',
      `${this.kills} kills • ${Math.round(this.matchDamageDealt)} dmg • ${durationSec}s in ${this.currentSector}`
    );

    this.callbacks.onMatchEnd({
      victory,
      kills: this.kills,
      damageDealt: Math.round(this.matchDamageDealt),
      xpEarned,
      goldEarned,
      durationSec,
      mode: this.gameMode,
      mapId: this.worldConfig.mapId,
      worldSeed: this.worldConfig.seed,
      sector: this.currentSector,
      events: [...this.matchEvents],
      deathReplay: !victory ? this.frozenDeathReplay : null,
    });
  }

  private ensureMinimapBackdrop(w: number, h: number): HTMLCanvasElement {
    const key = `${w}x${h}:${this.worldConfig.biome}`;
    if (this.minimapBackdropCanvas && this.minimapBackdropKey === key) {
      return this.minimapBackdropCanvas;
    }

    const off = this.minimapBackdropCanvas ?? document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    if (!ctx) return off;

    const cx = w / 2;
    const cy = h / 2;
    const scale = w / WORLD_SIZE;

    // Samundar Ocean & 1.28km Mega-Island backdrop (cached once per biome/size for zero per-frame terrain overhead)
    ctx.fillStyle = '#071a30';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle =
      this.worldConfig.biome === 'ember_dusk'
        ? '#58432a'
        : this.worldConfig.biome === 'night_ops'
          ? '#1e2c3a'
          : '#2f4d2c';
    ctx.beginPath();
    ctx.arc(cx, cy, (HALF_WORLD - 28) * scale, 0, Math.PI * 2);
    ctx.fill();

    // Coastal shoreline contour
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Amazon Jungle canopy patch (SE quadrant)
    ctx.fillStyle = 'rgba(21, 128, 61, 0.55)';
    ctx.beginPath();
    ctx.arc(cx + 185 * scale, cy + 165 * scale, 98 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Khet golden farmland patch (SW quadrant)
    ctx.fillStyle = 'rgba(217, 119, 6, 0.42)';
    ctx.fillRect(cx + (-185 - 75) * scale, cy + (165 - 65) * scale, 150 * scale, 130 * scale);

    // Winding Nadi River
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let z = -540; z <= 540; z += 40) {
      const rx = cx + getNadiCenterX(z) * scale;
      const rz = cy + z * scale;
      if (z === -540) ctx.moveTo(rx, rz);
      else ctx.lineTo(rx, rz);
    }
    ctx.stroke();

    // Highway Grid
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.3)';
    ctx.lineWidth = 1.4;
    const gridPos = [-295, 0, 295];
    for (let i = 0; i < gridPos.length; i++) {
      const p = gridPos[i] * scale;
      ctx.beginPath();
      ctx.moveTo(cx + p, cy - 300 * scale);
      ctx.lineTo(cx + p, cy + 300 * scale);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 300 * scale, cy + p);
      ctx.lineTo(cx + 300 * scale, cy + p);
      ctx.stroke();
    }

    // Steel Railway Track Loop
    const railTrack = getRailwayTrack();
    const railSamples = railTrack?.samples ?? [];
    if (railSamples.length > 2) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([2.5, 2]);
      ctx.beginPath();
      for (let i = 0; i < railSamples.length; i += 4) {
        const pt = railSamples[i];
        const rx = cx + pt.x * scale;
        const rz = cy + pt.z * scale;
        if (i === 0) ctx.moveTo(rx, rz);
        else ctx.lineTo(rx, rz);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // 9 District Pins
    ctx.fillStyle = 'rgba(251, 191, 36, 0.65)';
    for (let m = 0; m < GAME_MAPS.length; m++) {
      const dm = GAME_MAPS[m];
      ctx.fillRect(cx + dm.centerX * scale - 1.75, cy + dm.centerZ * scale - 1.75, 3.5, 3.5);
    }

    this.minimapBackdropCanvas = off;
    this.minimapBackdropKey = key;
    return off;
  }

  private drawMinimap() {
    const canvas = this.minimapCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = w / WORLD_SIZE;

    // Fast single-blit cached static island layer
    const backdrop = this.ensureMinimapBackdrop(w, h);
    ctx.drawImage(backdrop, 0, 0);

    // Safe Zone circle
    if (this.gameMode !== 'OPENWORLD') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, this.zoneRadius * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Supply crates (gold)
    ctx.fillStyle = '#f59e0b';
    for (let i = 0; i < this.crates.length; i++) {
      const c = this.crates[i];
      if (c.collected) continue;
      ctx.fillRect(cx + c.x * scale - 1.5, cy + c.z * scale - 1.5, 3, 3);
    }

    // Tier-based Loot Chests
    for (let i = 0; i < this.lootChests.length; i++) {
      const ch = this.lootChests[i];
      if (ch.opened) continue;
      ctx.fillStyle =
        ch.tier === 'legendary' ? '#f59e0b' : ch.tier === 'epic' ? '#c084fc' : ch.tier === 'rare' ? '#38bdf8' : '#4ade80';
      ctx.fillRect(cx + ch.x * scale - 1.5, cy + ch.z * scale - 1.5, 3, 3);
    }

    // Nearby ground loot (lime dots)
    ctx.fillStyle = '#a3e635';
    for (let i = 0; i < this.groundLoot.length; i++) {
      const gl = this.groundLoot[i];
      if (gl.collected) continue;
      if (Math.hypot(gl.x - this.playerX, gl.z - this.playerZ) < 120) {
        ctx.fillRect(cx + gl.x * scale - 1, cy + gl.z * scale - 1, 2, 2);
      }
    }

    // Vehicles (cyan)
    ctx.fillStyle = '#22d3ee';
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.destroyed) continue;
      ctx.fillRect(cx + v.x * scale - 1.5, cy + v.z * scale - 1.5, 3, 3);
    }

    // Nearby bots (red blips within 220m)
    ctx.fillStyle = '#ef4444';
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive) continue;
      if (Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 220) {
        ctx.beginPath();
        ctx.arc(cx + b.x * scale, cy + b.z * scale, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const px = Math.max(4, Math.min(w - 4, cx + this.playerX * scale));
    const py = Math.max(4, Math.min(h - 4, cy + this.playerZ * scale));

    // Active custom Waypoint pin & dashed route line
    if (this.mapWaypoint) {
      const wx = Math.max(4, Math.min(w - 4, cx + this.mapWaypoint.x * scale));
      const wy = Math.max(4, Math.min(h - 4, cy + this.mapWaypoint.z * scale));
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(wx, wy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#022c22';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Player chevron
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(this.activeVehicle ? -this.activeVehicle.yaw + Math.PI : -this.playerYaw);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(3.8, 4.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-3.8, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private emitHudSnapshot() {
    const nearVeh = !this.activeVehicle ? this.findNearestVehicle(7.5) : null;
    const isFlyingVeh = Boolean(
      this.activeVehicle &&
        (this.activeVehicle.cfg.mobility === 'air' || this.activeVehicle.cfg.mobility === 'magic_air')
    );
    const isWaterVeh = Boolean(this.activeVehicle && this.activeVehicle.cfg.mobility === 'water');

    const interactPrompt = this.activeVehicle
      ? isFlyingVeh
        ? `[F] EXIT ${this.activeVehicle.cfg.name}  •  [SPACE] UP / [SHIFT] DOWN`
        : `[F] EXIT ${this.activeVehicle.cfg.name}  •  [SPACE] ${this.activeVehicle.cfg.special}`
      : nearVeh
        ? `[F] DRIVE ${nearVeh.cfg.name}`
        : '';

    const headingDeg = ((Math.round((-this.playerYaw * 180) / Math.PI) % 360) + 360) % 360;
    const ads = this.isAdsActive();
    const activeW = this.activeWeapons[this.weaponIdx];
    const activeWeather: DynamicWeatherState =
      this.weatherOverride === 'storm'
        ? 'rain'
        : this.weatherOverride === 'clear'
          ? 'clear'
          : this.weatherCycleState;

    const activeSeats: VehicleSeatSnapshot[] = this.activeVehicle
      ? this.activeVehicle.seats.map((slot, idx) => ({
          index: idx,
          role: idx === 0 ? 'DRIVER' : 'PASSENGER',
          occupant: slot.name,
          isPlayer: idx === this.playerSeatIndex,
        }))
      : [];

    const bagDef = getBagById(this.wardrobe.bagId);
    const bagMax = 120 + bagDef.capacityBonus;
    const totalAmmoRes =
      (this.activeWeapons[0].melee ? 0 : this.weaponReserve[0]) +
      (this.activeWeapons[1].melee ? 0 : this.weaponReserve[1]);
    const bagUsed = Math.min(
      bagMax,
      this.medkits * 12 +
        this.bandages * 3 +
        this.energyDrinks * 8 +
        this.armorKits * 10 +
        this.glooWallsCount * 9 +
        Math.round(totalAmmoRes * 0.14)
    );

    const weaponSlots: WeaponSlotSnapshot[] = ([0, 1, 2] as const).map((idx) => {
      const w = this.activeWeapons[idx];
      return {
        idx,
        id: w.id,
        name: w.name,
        category: w.category,
        rarity: w.rarity,
        damage: w.damage,
        magSize: w.magSize,
        ammo: this.weaponAmmo[idx],
        reserve: this.weaponReserve[idx],
        melee: Boolean(w.melee),
      };
    });

    const nearbyLoot: NearbyLootItem[] = [];
    if (
      !this.activeVehicle &&
      this.matchStage !== 'flyby' &&
      this.matchStage !== 'skydive' &&
      this.matchStage !== 'parachute'
    ) {
      for (let i = 0; i < this.groundLoot.length; i++) {
        const g = this.groundLoot[i];
        if (g.collected) continue;
        const d = Math.hypot(g.x - this.playerX, g.z - this.playerZ);
        if (d <= 8.2) {
          const wDef = g.weaponId ? getWeaponById(g.weaponId) : undefined;
          nearbyLoot.push({
            id: g.id,
            kind: g.kind,
            label: g.label,
            weaponId: g.weaponId,
            category: wDef?.category,
            rarity: wDef?.rarity,
            damage: wDef?.damage,
            dist: Math.round(d * 10) / 10,
          });
        }
      }
      nearbyLoot.sort((a, b) => a.dist - b.dist);
      if (nearbyLoot.length > 8) nearbyLoot.length = 8;
    }

    const groundAtPlayer = this.sampleHeight(this.playerX, this.playerZ);
    const dropAltitudeM = Math.max(0, Math.round(this.playerY - groundAtPlayer));
    const heroDef = getHeroConfig(this.selectedHero);
    const mapDef = getMapDef(this.worldConfig.mapId);
    const flybyProgress =
      this.matchStage === 'flyby' ? Math.max(0, Math.min(1, this.flybyElapsed / this.flybyDuration)) : 1;

    this.callbacks.onHudSnapshot({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      ep: Math.round(this.ep),
      maxEp: this.maxEp,
      armorHp: Math.round(this.armorHp),
      maxArmorHp: this.maxArmorHp,
      helmetLevel: getHelmetById(this.wardrobe.helmetId).level,
      bagLevel: bagDef.level,
      bagUsed,
      bagMax,
      kills: this.kills,
      alive: this.getAliveCount(),
      mode: this.gameMode,
      matchStage: this.matchStage,
      stageCountdown:
        this.matchStage === 'flyby'
          ? Math.ceil(Math.max(0, this.flybyDuration - this.flybyElapsed))
          : Math.ceil(this.stageCountdown),
      flybyProgress,
      heroName: heroDef.name,
      heroTag: heroDef.tag,
      heroPerk: heroDef.perk,
      mapName: mapDef.name,
      mapSubtitle: mapDef.subtitle,
      dropAltitudeM,
      parachuteOpen: this.matchStage === 'parachute',
      liftCooldown: Math.round(this.liftCooldown * 10) / 10,
      liftMaxCooldown: this.liftMaxCooldown,
      nearLiftPad: this.nearLiftPad,
      sector: this.currentSector,
      headingDeg,
      weaponIdx: this.weaponIdx,
      weaponNames: [
        this.activeWeapons[0].name,
        this.activeWeapons[1].name,
        this.activeWeapons[2].name,
      ],
      weaponSlots,
      activeWeaponName: activeW.name,
      activeWeaponCategory: activeW.category,
      isMeleeWeapon: Boolean(activeW.melee),
      ammo: this.weaponAmmo[this.weaponIdx],
      reserve: this.weaponReserve[this.weaponIdx],
      reloading: this.reloadTimer > 0,
      ads,
      sniperScope: ads && (activeW.category === 'SNIPER' || this.scopeZoom >= 2),
      scopeZoom: this.scopeZoom,
      stance: this.stance,
      medkits: this.medkits,
      bandages: this.bandages,
      energyDrinks: this.energyDrinks,
      armorKits: this.armorKits,
      glooWalls: this.glooWallsCount,
      inVehicle: Boolean(this.activeVehicle),
      vehicleName: this.activeVehicle?.cfg.name || getVehicleConfig(this.selectedVehicle).name,
      vehicleSpecial: this.activeVehicle?.cfg.special || '',
      vehicleCamMode: this.vehicleCamMode,
      vehicleSeatIndex: this.playerSeatIndex,
      vehicleSeats: activeSeats,
      vehicleOnRail: Boolean(this.activeVehicle?.onRail),
      isFlyingVehicle: isFlyingVeh,
      isWaterVehicle: isWaterVeh,
      altitudeM: this.activeVehicle ? Math.round(this.activeVehicle.altitude) : 0,
      speedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 3.4) : 0,
      interactPrompt,
      nearbyLootPrompt: this.nearbyLootPrompt,
      nearbyLoot,
      terrainSurface: this.currentTerrainSurface,
      zoneRadius: Math.round(this.zoneRadius),
      zoneTimer: Math.round(this.zoneTimer),
      outsideZone: this.matchStage === 'combat' && this.gameMode !== 'OPENWORLD' && Math.hypot(this.playerX, this.playerZ) > this.zoneRadius,
      hitmarkerKind: this.hitmarkerKind,
      damageFlash: this.damageFlash,
      weatherMode: this.weatherOverride,
      weatherCycle: activeWeather,
      activeEmote: this.activeEmoteId,
      pointerLocked: this.pointerLocked,
      fpsTarget: this.settings.fpsTarget,
      liveFps: this.telemetry.fps,
      waypointActive: Boolean(this.mapWaypoint),
      waypointDistM: this.mapWaypoint
        ? Math.round(Math.hypot(this.mapWaypoint.x - this.playerX, this.mapWaypoint.z - this.playerZ))
        : 0,
      waypointBearingDeg: this.mapWaypoint
        ? ((Math.round((Math.atan2(this.mapWaypoint.x - this.playerX, -(this.mapWaypoint.z - this.playerZ)) * 180) / Math.PI) % 360) + 360) % 360
        : 0,
      autoSprintLocked: this.autoSprintLocked,
      supplyDropCooldown: Math.ceil(this.supplyDropCooldown),
      supplyDropMaxCooldown: this.supplyDropMaxCooldown,
    });
  }

  // ==================== 10-SECOND DEATH REPLAY & ATTACKER-POV KILLCAM ====================
  private findKillcamAttacker(): BotEntity | null {
    if (this.lastAttacker?.id != null) {
      for (let i = 0; i < this.bots.length; i++) {
        if (this.bots[i].id === this.lastAttacker.id) return this.bots[i];
      }
    }
    let best: BotEntity | null = null;
    let bestD = 95;
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive || b.airborne) continue;
      const d = Math.hypot(b.x - this.playerX, b.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  private sampleKillcamRing(dt: number, force = false) {
    this.killcamSampleAccum += dt;
    if (!force && this.killcamSampleAccum < 0.1) return;
    if (!force) {
      this.killcamSampleAccum -= 0.1;
      if (this.killcamSampleAccum > 0.2) this.killcamSampleAccum = 0;
    }

    const attackerBot = this.findKillcamAttacker();
    const slot = this.killcamRing[this.killcamCursor];
    slot.t = this.elapsedTime;
    slot.px = Number(this.playerX.toFixed(2));
    slot.py = Number(this.playerY.toFixed(2));
    slot.pz = Number(this.playerZ.toFixed(2));
    slot.pyaw = Number(this.playerYaw.toFixed(3));
    slot.ppitch = Number(this.playerPitch.toFixed(3));
    slot.pHp = Math.round(this.hp);
    slot.pCrouch = this.stance !== 'STAND';
    slot.pInVehicle = Boolean(this.activeVehicle);

    if (attackerBot) {
      slot.ax = Number(attackerBot.x.toFixed(2));
      slot.ay = Number(attackerBot.y.toFixed(2));
      slot.az = Number(attackerBot.z.toFixed(2));
      slot.ayaw = Number(attackerBot.yaw.toFixed(3));
      slot.aHp = Math.round(attackerBot.hp);
      slot.aCrouch = attackerBot.crouching;
    } else {
      slot.ax = Number((this.playerX - Math.sin(this.playerYaw) * 14).toFixed(2));
      slot.ay = Number(this.playerY.toFixed(2));
      slot.az = Number((this.playerZ - Math.cos(this.playerYaw) * 14).toFixed(2));
      slot.ayaw = Number(this.playerYaw.toFixed(3));
      slot.aHp = 100;
      slot.aCrouch = false;
    }
    slot.fired = this.killcamFiredFlag;
    slot.hitPlayer = this.killcamHitFlag;
    this.killcamFiredFlag = false;
    this.killcamHitFlag = false;

    this.killcamCursor = (this.killcamCursor + 1) % this.killcamBufferSize;
    if (this.killcamCount < this.killcamBufferSize) {
      this.killcamCount++;
    }
  }

  private buildDeathReplayPayload(cause: RagdollCause): DeathReplayPayload | null {
    if (this.killcamCount === 0) return null;
    const frames: KillcamFrame[] = [];
    const startIdx =
      this.killcamCount < this.killcamBufferSize ? 0 : this.killcamCursor;
    const baseT = this.killcamRing[startIdx].t;

    for (let i = 0; i < this.killcamCount; i++) {
      const idx = (startIdx + i) % this.killcamBufferSize;
      const src = this.killcamRing[idx];
      frames.push({
        t: Number(Math.max(0, src.t - baseT).toFixed(2)),
        px: src.px,
        py: src.py,
        pz: src.pz,
        pyaw: src.pyaw,
        ppitch: src.ppitch,
        pHp: src.pHp,
        pCrouch: src.pCrouch,
        pInVehicle: src.pInVehicle,
        ax: src.ax,
        ay: src.ay,
        az: src.az,
        ayaw: src.ayaw,
        aHp: src.aHp,
        aCrouch: src.aCrouch,
        fired: src.fired,
        hitPlayer: src.hitPlayer,
      });
    }

    const attackerBot = this.findKillcamAttacker();
    const attackerMeta = this.lastAttacker;
    const durationSec = Number(
      Math.max(0.5, frames[frames.length - 1]?.t || 0.5).toFixed(2)
    );

    return {
      worldSeed: this.worldConfig.seed,
      mapId: this.worldConfig.mapId,
      biome: this.worldConfig.biome,
      mode: this.gameMode,
      sector: this.currentSector,
      cause,
      isHeadshot: Boolean(attackerMeta?.isHeadshot || cause === 'headshot'),
      playerCallsign: 'OPERATOR',
      playerHeroId: this.selectedHero,
      playerWeaponName: this.activeWeapons[this.weaponIdx]?.name || 'AK-47 DRAGON',
      attackerId: attackerMeta?.id ?? attackerBot?.id ?? null,
      attackerName: attackerMeta?.name || attackerBot?.name || 'HOSTILE RECON',
      attackerHeroId: attackerMeta?.heroId || attackerBot?.heroId || 'vanguard_recon',
      attackerWeaponName:
        attackerMeta?.weaponName || attackerBot?.weaponDef.name || 'AK-47 DRAGON',
      durationSec,
      frames,
    };
  }

  public startKillcamReplay(clip: DeathReplayClip) {
    if (!clip || !clip.frames || clip.frames.length === 0) return;
    this.stopKillcamReplay();
    audioFX.stopVehicleEngine();
    this.exitCanvasPointerLock();

    this.killcamClip = clip;
    this.killcamActive = true;
    this.killcamTime = 0;
    this.killcamPaused = false;
    this.killcamSpeed = 1;
    this.killcamLastStepIdx = -1;
    this.killcamProgressEmitAccum = 0;

    this.lobbyGroup.visible = false;
    this.worldGroup.visible = true;
    if (this.playerMesh) this.playerMesh.visible = false;
    for (let i = 0; i < this.botMeshPool.length; i++) {
      this.botMeshPool[i].mesh.visible = false;
    }

    const actorGroup = new THREE.Group();
    const attackerWeapon =
      ARSENAL_WEAPONS.find((w) => w.name === clip.attackerWeaponName) || ARSENAL_WEAPONS[0];
    const victimWeapon =
      ARSENAL_WEAPONS.find((w) => w.name === clip.playerWeaponName) || ARSENAL_WEAPONS[0];

    const attackerMesh = createCharacterModel((clip.attackerHeroId as HeroId) || 'vanguard_recon', {
      weaponDef: attackerWeapon,
      weaponSkin: 'crimson_fury',
    });
    const victimMesh = createCharacterModel((clip.playerHeroId as HeroId) || this.selectedHero, {
      weaponDef: victimWeapon,
      weaponSkin: this.selectedSkin,
      wardrobe: this.wardrobe,
    });

    actorGroup.add(attackerMesh, victimMesh);
    this.worldGroup.add(actorGroup);
    this.killcamActorGroup = actorGroup;
    this.killcamAttackerMesh = attackerMesh;
    this.killcamVictimMesh = victimMesh;

    this.updateKillcam(0);
    this.emitKillcamProgress();
  }

  public stopKillcamReplay() {
    if (!this.killcamActive && !this.killcamActorGroup) return;
    this.killcamActive = false;
    this.killcamClip = null;
    this.killcamPaused = false;
    this.muzzleLight.intensity = 0;

    if (this.killcamActorGroup) {
      this.worldGroup.remove(this.killcamActorGroup);
      disposeObject3D(this.killcamActorGroup);
      this.killcamActorGroup = null;
      this.killcamAttackerMesh = null;
      this.killcamVictimMesh = null;
    }
    if (this.playerMesh) {
      this.playerMesh.visible = !this.playerEliminated;
    }
    this.callbacks.onKillcamProgress?.(null);
  }

  public setKillcamPaused(paused: boolean) {
    if (!this.killcamActive) return;
    this.killcamPaused = paused;
    this.emitKillcamProgress();
  }

  public setKillcamSpeed(speed: number) {
    if (!this.killcamActive) return;
    this.killcamSpeed = speed === 0.5 ? 0.5 : 1;
    this.emitKillcamProgress();
  }

  public seekKillcamTime(t: number) {
    if (!this.killcamActive || !this.killcamClip) return;
    this.killcamTime = Math.max(0, Math.min(this.killcamClip.durationSec, t));
    this.killcamLastStepIdx = -1;
    this.updateKillcam(0);
    this.emitKillcamProgress();
  }

  private emitKillcamProgress() {
    if (!this.killcamActive || !this.killcamClip) return;
    this.callbacks.onKillcamProgress?.({
      active: true,
      paused: this.killcamPaused,
      speed: this.killcamSpeed,
      currentTime: Number(this.killcamTime.toFixed(2)),
      durationSec: this.killcamClip.durationSec,
      attackerName: this.killcamClip.attackerName,
      attackerWeaponName: this.killcamClip.attackerWeaponName,
      isHeadshot: this.killcamClip.isHeadshot,
      cause: this.killcamClip.cause,
      sector: this.killcamClip.sector,
    });
  }

  private updateKillcam(dt: number) {
    const clip = this.killcamClip;
    if (!clip || clip.frames.length === 0) return;

    if (!this.killcamPaused && dt > 0) {
      this.killcamTime += dt * this.killcamSpeed;
      if (this.killcamTime >= clip.durationSec) {
        this.killcamTime = clip.durationSec;
        this.killcamPaused = true;
        this.emitKillcamProgress();
      }
    }

    const frames = clip.frames;
    let idx = 0;
    while (idx < frames.length - 2 && frames[idx + 1].t < this.killcamTime) {
      idx++;
    }
    const f0 = frames[idx];
    const f1 = frames[Math.min(frames.length - 1, idx + 1)];
    const span = Math.max(0.001, f1.t - f0.t);
    const alpha = f0 === f1 ? 0 : Math.max(0, Math.min(1, (this.killcamTime - f0.t) / span));

    const ax = THREE.MathUtils.lerp(f0.ax, f1.ax, alpha);
    const ay = THREE.MathUtils.lerp(f0.ay, f1.ay, alpha);
    const az = THREE.MathUtils.lerp(f0.az, f1.az, alpha);
    const px = THREE.MathUtils.lerp(f0.px, f1.px, alpha);
    const py = THREE.MathUtils.lerp(f0.py, f1.py, alpha);
    const pz = THREE.MathUtils.lerp(f0.pz, f1.pz, alpha);

    // Aim attacker directly along line of fire toward the player
    const toVictimX = px - ax;
    const toVictimZ = pz - az;
    const dist = Math.hypot(toVictimX, toVictimZ) || 1;
    const aimYaw = dist > 0.2 ? Math.atan2(toVictimX, toVictimZ) : f0.ayaw;

    if (this.killcamAttackerMesh) {
      this.killcamAttackerMesh.position.set(ax, ay, az);
      this.killcamAttackerMesh.rotation.y = aimYaw;
      const aRig = this.killcamAttackerMesh.userData as CharacterRigData | undefined;
      if (aRig) {
        const sw = Math.sin(this.killcamTime * 7.5) * 0.42;
        aRig.bodyGroup.position.y = f0.aCrouch ? -0.3 : 0;
        aRig.leftLeg.rotation.x = sw;
        aRig.rightLeg.rotation.x = -sw;
        aRig.rightArm.rotation.set(-0.72, 0.12, -0.05);
        aRig.rightElbow.rotation.set(-0.95, 0, 0);
        aRig.leftArm.rotation.set(-0.82, -0.45, -0.12);
        aRig.leftElbow.rotation.set(-0.78, 0, 0);
      }
    }

    if (this.killcamVictimMesh) {
      this.killcamVictimMesh.position.set(px, py, pz);
      this.killcamVictimMesh.rotation.y = f0.pyaw + Math.PI;
      const vRig = this.killcamVictimMesh.userData as CharacterRigData | undefined;
      if (vRig) {
        const sw = Math.sin(this.killcamTime * 7.8) * 0.45;
        vRig.bodyGroup.position.y = f0.pCrouch ? -0.3 : 0;
        vRig.leftLeg.rotation.x = sw;
        vRig.rightLeg.rotation.x = -sw;
        // Drop victim slightly in the final 0.25s of elimination
        const nearEnd = clip.durationSec - this.killcamTime < 0.25;
        vRig.bodyGroup.rotation.x = nearEnd ? -0.85 : 0;
      }
    }

    // Trigger bullet tracer & muzzle flash once per shot frame
    if (idx !== this.killcamLastStepIdx) {
      this.killcamLastStepIdx = idx;
      if (f0.fired || f0.hitPlayer) {
        _v1.set(ax, ay + (f0.aCrouch ? 1.05 : 1.4), az);
        _v2.set(px, py + 1.25, pz);
        this.spawnTracer(_v1, _v2, f0.hitPlayer ? 0xf43f5e : 0xf97316);
        this.muzzleLight.position.set(ax, ay + 1.4, az);
        this.muzzleLight.intensity = 2.6;
        this.muzzleFlashTimer = 0.06;
        if (f0.hitPlayer) {
          this.spawnImpactParticles(_v2, clip.isHeadshot ? 0xf43f5e : 0xfbbf24);
        }
      }
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      if (this.muzzleFlashTimer <= 0) this.muzzleLight.intensity = 0;
    }

    this.updateFx(dt);

    // Attacker over-the-shoulder tactical POV looking directly downrange toward the victim
    const backX = -Math.sin(aimYaw);
    const backZ = -Math.cos(aimYaw);
    const rightX = Math.cos(aimYaw);
    const rightZ = -Math.sin(aimYaw);
    _camTarget.set(ax + backX * 2.55 + rightX * 0.62, ay + 1.92, az + backZ * 2.55 + rightZ * 0.62);
    if (dt === 0) {
      this.camera.position.copy(_camTarget);
    } else {
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-14 * dt));
    }
    _camLook.set(px, py + 1.25, pz);
    this.camera.lookAt(_camLook);

    this.updateSunShadowRig(px, py, pz);

    this.killcamProgressEmitAccum += dt;
    if (this.killcamProgressEmitAccum >= 0.08) {
      this.killcamProgressEmitAccum = 0;
      this.emitKillcamProgress();
    }
  }

  public getAntiCheatSample(): AntiCheatTelemetrySample | null {
    if (this.phase !== 'playing' || this.killcamActive) return null;
    const activeW = this.activeWeapons[this.weaponIdx];
    const speedKmh = this.activeVehicle
      ? Math.round(Math.abs(this.activeVehicle.speed) * 3.4)
      : this.onGround
        ? 28
        : 95;
    return {
      hp: Math.round(this.hp * 10) / 10,
      maxHp: this.maxHp,
      armorHp: Math.round(this.armorHp * 10) / 10,
      maxArmorHp: this.maxArmorHp,
      ammo: this.weaponAmmo[this.weaponIdx] ?? 0,
      magSize: Math.max(1, activeW?.magSize ?? 99),
      speedKmh,
      kills: this.kills,
      inVehicle: Boolean(this.activeVehicle),
      matchStage: this.matchStage,
      x: Math.round(this.playerX * 10) / 10,
      z: Math.round(this.playerZ * 10) / 10,
    };
  }

  public getHeroDisplayName(): string {
    return getHeroConfig(this.selectedHero).name;
  }

  public getVehicleDisplayName(): string {
    return getVehicleConfig(this.selectedVehicle).name;
  }

  public dispose() {
    this.disposed = true;
    this.stopKillcamReplay();
    audioFX.stopVehicleEngine();
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.softTimerId);
    this.resizeObserver.disconnect();

    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    const dom = this.renderer.domElement;
    dom.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    dom.removeEventListener('contextmenu', this.boundContextMenu);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    document.removeEventListener('pointerlockerror', this.boundPointerLockError);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
    dom.removeEventListener('touchstart', this.boundTouchStart);
    dom.removeEventListener('touchmove', this.boundTouchMove);
    window.removeEventListener('touchend', this.boundTouchEnd);
    dom.removeEventListener('webglcontextlost', this.boundContextLost);
    dom.removeEventListener('webglcontextrestored', this.boundContextRestored);

    this.clearProceduralWorld();
    this.tracers.forEach((t) => {
      t.line.geometry.dispose();
      t.mat.dispose();
    });
    this.particles.forEach((p) => {
      p.mat.dispose();
    });
    this.particleGeo?.dispose();
    disposeObject3D(this.lobbyGroup);
    if (this.lobbySkyDome) disposeObject3D(this.lobbySkyDome);
    if (this.worldSkyDome) disposeObject3D(this.worldSkyDome);
    this.bloomPass?.dispose();
    this.gradePass?.dispose();
    this.fxaaPass?.dispose();
    this.composer?.dispose();
    this.hdrRT?.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
