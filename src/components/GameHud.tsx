import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Backpack,
  Camera,
  CloudFog,
  CloudRain,
  Crosshair,
  Footprints,
  Gamepad2,
  Heart,
  MapPin,
  Maximize2,
  Megaphone,
  Minimize2,
  PackageOpen,
  Pause,
  Plane,
  Rocket,
  RotateCw,
  Settings,
  Shield,
  SlidersHorizontal,
  Smile,
  Sun,
  TrainFront,
  Trash2,
  Truck,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { EMOTES } from '../game/catalog.ts';
import type { ControlPreset } from '../game/settings.ts';
import type {
  HudControlId,
  HudLayoutState,
  HudSlotId,
  HudSlotLayout,
} from '../game/hudLayout.ts';
import type {
  BackpackConsumable,
  DamagePopupEvent,
  HudSnapshot,
  KillFeedEvent,
  KillstreakEvent,
  ScopeZoom,
} from '../game/ThreeEngine.ts';
import type { FastNarrativeDispatch } from '../lib/apiClient.ts';
import { CustomHudEditor } from './CustomHudEditor.tsx';
import { VoiceRadioIndicator } from './VoiceRadioIndicator.tsx';

interface GameHudProps {
  hud: HudSnapshot;
  callsign: string;
  gold?: number;
  equippedEmotes: string[];
  muted: boolean;
  isFullscreen: boolean;
  touchControlsVisible: boolean;
  touchHudOpacity: number;
  buttonScale: number;
  controlPreset: ControlPreset;
  leftFireButton: boolean;
  hudLayoutState: HudLayoutState;
  isCustomizingHud: boolean;
  damagePopups: DamagePopupEvent[];
  killFeed: KillFeedEvent[];
  activeKillstreak: KillstreakEvent | null;
  toastMessage: string | null;
  liveDispatch: FastNarrativeDispatch | null;
  onBindMinimap: (canvas: HTMLCanvasElement | null) => void;
  onOpenTacticalMap: () => void;
  onToggleAutoSprint: () => void;
  onCallSupplyDrop: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onToggleTouchControls: () => void;
  onOpenSettings: () => void;
  onOpenHudEditor: () => void;
  onChangeHudLayout: (next: HudLayoutState) => void;
  onResetHudSlot: (slotId: HudSlotId) => void;
  onSaveHudEditor: () => void;
  onExitHudEditor: () => void;
  onSwitchWeapon: (idx: number) => void;
  onReload: () => void;
  onMedkit: () => void;
  onDeployGloo: () => void;
  onInteractLoot: () => void;
  onSkipFlyby: () => void;
  onSkipStaging: () => void;
  onDeployParachute: () => void;
  onTriggerLift: () => void;
  onPickupGroundItem: (id: number, targetSlot?: 0 | 1 | 2) => void;
  onDropWeaponSlot: (slotIdx: 0 | 1 | 2) => void;
  onSwapWeaponSlots: (a: 0 | 1 | 2, b: 0 | 1 | 2) => void;
  onUseBackpackItem: (item: BackpackConsumable) => void;
  onDropBackpackItem: (item: 'medkit' | 'bandage' | 'energy' | 'gloo' | 'ammo') => void;
  onTriggerEmote: (emoteId: string) => void;
  onToggleVehicle: () => void;
  onJumpOrSpecial: () => void;
  onMobileHandbrake: (active: boolean) => void;
  onMobileAltitude: (dir: 'up' | 'down' | 'none') => void;
  onToggleAds: () => void;
  onSetScope: (zoom: ScopeZoom) => void;
  onSwitchSeat: (seatIdx: number) => void;
  onBoardSquad: () => void;
  onCycleVehicleCam: () => void;
  onVehicleHorn: () => void;
  onCycleStance: (target: 'CROUCH' | 'PRONE') => void;
  onMobileMove: (x: number, y: number) => void;
  onMobileFire: (down: boolean) => void;
  onApplyChoice: (choice: FastNarrativeDispatch['choices'][number]) => void;
  onDismissDispatch: () => void;
}

function compassLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

// Crisp angled bullet glyph matching Free Fire Fire button
const BulletGlyph: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M18.8 5.2c-1-.9-3.1-.5-5 .9l-6.9 6.9 4.1 4.1 6.9-6.9c1.4-1.9 1.8-4 .9-5zm-12.7 9-2.1 2.1 4.1 4.1 2.1-2.1-4.1-4.1z" />
  </svg>
);

// Clean rifle silhouette matching Free Fire weapon slot
const RifleGlyph: React.FC<{ className?: string }> = ({ className = 'h-5 w-14' }) => (
  <svg viewBox="0 0 64 20" fill="currentColor" className={className} aria-hidden="true">
    <path d="M4 9h14l3-2h18l2 2h19v2H46l-2 2h-4l-1 4h-4l1-4h-8l-2 3h-3l1-3H14l-4 3H4V9zm22-4h8v1.5h-8V5z" />
  </svg>
);

const PistolGlyph: React.FC<{ className?: string }> = ({ className = 'h-4 w-7' }) => (
  <svg viewBox="0 0 28 20" fill="currentColor" className={className} aria-hidden="true">
    <path d="M3 5h19v4H13l-2 8H6l2-7H3V5z" />
  </svg>
);

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  callsign,
  gold = 500,
  equippedEmotes,
  muted,
  isFullscreen,
  touchControlsVisible,
  touchHudOpacity,
  buttonScale,
  leftFireButton,
  hudLayoutState,
  isCustomizingHud,
  damagePopups,
  killFeed,
  activeKillstreak,
  toastMessage,
  liveDispatch,
  onBindMinimap,
  onOpenTacticalMap,
  onToggleAutoSprint,
  onCallSupplyDrop,
  onTogglePause,
  onToggleMute,
  onToggleFullscreen,
  onToggleTouchControls,
  onOpenSettings,
  onOpenHudEditor,
  onChangeHudLayout,
  onResetHudSlot,
  onSaveHudEditor,
  onExitHudEditor,
  onSwitchWeapon,
  onReload,
  onMedkit,
  onDeployGloo,
  onInteractLoot,
  onSkipFlyby,
  onSkipStaging,
  onDeployParachute,
  onTriggerLift,
  onPickupGroundItem,
  onDropWeaponSlot,
  onSwapWeaponSlots,
  onUseBackpackItem,
  onDropBackpackItem,
  onTriggerEmote,
  onToggleVehicle,
  onJumpOrSpecial,
  onMobileHandbrake,
  onMobileAltitude,
  onToggleAds,
  onSetScope,
  onSwitchSeat,
  onBoardSquad,
  onCycleVehicleCam,
  onVehicleHorn,
  onCycleStance,
  onMobileMove,
  onMobileFire,
  onApplyChoice,
  onDismissDispatch,
}) => {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number; touchId: number } | null>(null);
  const dragRef = useRef<{
    id: HudControlId;
    startClientX: number;
    startClientY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [firingPressed, setFiringPressed] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);
  const [emoteDrawerOpen, setEmoteDrawerOpen] = useState(false);
  const [backpackOpen, setBackpackOpen] = useState(false);
  const [selectedControl, setSelectedControl] = useState<HudControlId>('weaponBox');
  const [viewportMetrics, setViewportMetrics] = useState(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1024,
    vh: typeof window !== 'undefined' ? window.innerHeight : 600,
  }));

  useEffect(() => {
    const updateViewport = () => {
      setViewportMetrics({ vw: window.innerWidth, vh: window.innerHeight });
    };
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
    };
  }, []);

  const responsiveHudScale = Math.max(
    0.66,
    Math.min(1, Math.min(viewportMetrics.vw / 640, viewportMetrics.vh / 370))
  );
  const isNarrowPortrait = viewportMetrics.vw < 520;

  const activeSlot: HudSlotLayout = hudLayoutState.slots[hudLayoutState.activeSlot];
  const isVehicleDriver = hud.inVehicle && hud.vehicleSeatIndex === 0;
  const isVehiclePassenger = hud.inVehicle && hud.vehicleSeatIndex > 0;
  const canUseWeapon = !hud.inVehicle || isVehiclePassenger;
  const effectiveScope: ScopeZoom = hud.ads
    ? hud.scopeZoom > 1
      ? hud.scopeZoom
      : hud.activeWeaponCategory === 'SNIPER'
        ? 8
        : 1
    : 1;
  const showMagnifiedScope = !isCustomizingHud && hud.ads && effectiveScope >= 2;

  useEffect(() => {
    onBindMinimap(minimapRef.current);
    return () => onBindMinimap(null);
  }, [onBindMinimap]);

  useEffect(() => {
    if (hud.inVehicle || isCustomizingHud) {
      setSprintLocked(false);
    }
    if (isCustomizingHud) {
      setBackpackOpen(false);
    }
  }, [hud.inVehicle, isCustomizingHud]);

  // Keyboard shortcut (Tab or I) to toggle working Tactical Backpack
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (isCustomizingHud) return;
      if (e.code === 'Tab' || e.code === 'KeyI') {
        e.preventDefault();
        setBackpackOpen((v) => !v);
      } else if (e.code === 'Escape' && backpackOpen) {
        setBackpackOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCustomizingHud, backpackOpen]);

  // Global pointer drag handling when customizing HUD buttons
  useEffect(() => {
    if (!isCustomizingHud) {
      dragRef.current = null;
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const vw = Math.max(320, window.innerWidth);
      const vh = Math.max(240, window.innerHeight);
      const dxPct = ((e.clientX - drag.startClientX) / vw) * 100;
      const dyPct = ((e.clientY - drag.startClientY) / vh) * 100;
      let nextX = Math.max(4, Math.min(96, drag.origXPct + dxPct));
      let nextY = Math.max(6, Math.min(94, drag.origYPct + dyPct));
      if (hudLayoutState.smartAdjust) {
        nextX = Math.round(nextX * 2) / 2;
        nextY = Math.round(nextY * 2) / 2;
      }

      const currentSlot = hudLayoutState.slots[hudLayoutState.activeSlot];
      onChangeHudLayout({
        ...hudLayoutState,
        slots: {
          ...hudLayoutState.slots,
          [hudLayoutState.activeSlot]: {
            ...currentSlot,
            [drag.id]: {
              ...currentSlot[drag.id],
              xPct: Number(nextX.toFixed(1)),
              yPct: Number(nextY.toFixed(1)),
            },
          },
        },
      });
    };

    const onPointerUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [isCustomizingHud, hudLayoutState, onChangeHudLayout]);

  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const epPct = Math.max(0, Math.min(100, Math.round((hud.ep / Math.max(1, hud.maxEp)) * 100)));
  const bagPct = Math.max(0, Math.min(100, Math.round((hud.bagUsed / Math.max(1, hud.bagMax)) * 100)));
  const isAirborneDrop = hud.matchStage === 'skydive' || hud.matchStage === 'parachute';

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!joyOriginRef.current || isCustomizingHud) return;
    const maxR = 34;
    const rawDx = clientX - joyOriginRef.current.x;
    const rawDy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(maxR, dist);
    const angle = Math.atan2(rawDy, rawDx);
    const kx = dist > 0.1 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0.1 ? Math.sin(angle) * clampedDist : 0;
    setKnobOffset({ x: kx, y: ky });
    if (sprintLocked) setSprintLocked(false);
    onMobileMove(kx / maxR, -ky / maxR);
  };

  const resetJoystick = () => {
    joyOriginRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    if (!sprintLocked) {
      onMobileMove(0, 0);
    }
  };

  const handleToggleSprintLock = () => {
    if (isCustomizingHud) return;
    const next = !sprintLocked;
    setSprintLocked(next);
    onMobileMove(0, next ? 1 : 0);
  };

  const weatherBadge =
    hud.weatherCycle === 'rain'
      ? {
          label: hud.inVehicle && !hud.isFlyingVehicle && !hud.isWaterVehicle ? 'RAIN•WET' : 'RAIN',
          cls: 'border-cyan-400/50 text-cyan-300',
          icon: <CloudRain className="h-2.5 w-2.5" />,
        }
      : hud.weatherCycle === 'fog'
        ? { label: 'FOG', cls: 'border-slate-400/50 text-slate-200', icon: <CloudFog className="h-2.5 w-2.5" /> }
        : { label: 'CLEAR', cls: 'border-amber-400/40 text-amber-300', icon: <Sun className="h-2.5 w-2.5" /> };

  const renderSlotWrapper = (
    id: HudControlId,
    children: React.ReactNode,
    options?: { applyGlobalScale?: boolean; zClass?: string }
  ) => {
    const tr = activeSlot[id];
    const isSelected = isCustomizingHud && selectedControl === id;
    const baseScale = options?.applyGlobalScale === false ? tr.size : tr.size * buttonScale;
    const scale = Number((baseScale * responsiveHudScale).toFixed(3));
    const opacity = tr.opacity * touchHudOpacity;
    const adjustedXPct =
      isNarrowPortrait && id === 'weaponBox'
        ? Math.min(76, tr.xPct)
        : isNarrowPortrait && id === 'joystick'
          ? Math.max(18, tr.xPct)
          : tr.xPct;

    return (
      <div
        key={id}
        onPointerDown={
          isCustomizingHud
            ? (e) => {
                e.stopPropagation();
                e.preventDefault();
                setSelectedControl(id);
                dragRef.current = {
                  id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origXPct: tr.xPct,
                  origYPct: tr.yPct,
                };
              }
            : undefined
        }
        style={{
          left: `${adjustedXPct}%`,
          top: `${tr.yPct}%`,
          opacity,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
        className={`pointer-events-auto fixed ${options?.zClass || 'z-20'} ${
          isCustomizingHud ? 'cursor-grab touch-none active:cursor-grabbing' : ''
        }`}
      >
        <div
          className={
            isCustomizingHud
              ? isSelected
                ? 'rounded-lg ring-2 ring-amber-400 ring-offset-1 ring-offset-amber-400/20'
                : 'rounded-lg ring-1 ring-white/25'
              : ''
          }
        >
          {children}
        </div>
      </div>
    );
  };

  if (hud.matchStage === 'flyby' && !isCustomizingHud) {
    const isHeroAct = hud.flybyProgress >= 0.44;
    const pct = Math.max(0, Math.min(100, Math.round(hud.flybyProgress * 100)));
    return (
      <div className="mobile-safe-area pointer-events-none fixed inset-0 z-30 flex select-none flex-col justify-between overflow-hidden">
        {/* Top Cinematic Letterbox Bar */}
        <div className="flex items-center justify-between border-b border-amber-400/20 bg-[#04070f]/95 px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-sm bg-amber-400" />
            <span className="font-mono text-[10px] font-black uppercase tracking-[0.22em] text-amber-300 sm:text-xs">
              CINEMATIC DEPLOY
            </span>
            <span className="hidden text-[10px] font-bold uppercase tracking-widest text-slate-400 sm:inline">
              • {hud.mode} • {hud.alive} OPERATORS
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] font-black tabular-nums text-amber-300">
              {hud.stageCountdown}s
            </span>
            <button
              type="button"
              onClick={onSkipFlyby}
              className="pointer-events-auto cursor-pointer rounded border border-amber-400/60 bg-amber-500/20 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200 transition-colors hover:bg-amber-400/30 active:scale-95 sm:px-3 sm:text-[11px]"
            >
              SKIP INTRO
            </button>
          </div>
        </div>

        {/* Center 3D Flyby Viewport — 100% Unobstructed */}
        <div className="flex-1" />

        {/* Bottom Cinematic Letterbox Bar (Map Establishing Sweep -> Hero Reveal Showcase) */}
        <div className="border-t border-amber-400/20 bg-[#04070f]/95 px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="mx-auto flex max-w-5xl items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[9px] font-black uppercase tracking-[0.22em] text-amber-400 sm:text-[10px]">
                <span>{isHeroAct ? 'OPERATOR SHOWCASE' : 'DROP SECTOR'}</span>
                {isHeroAct && (
                  <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-[9px] text-amber-300">
                    {hud.heroTag}
                  </span>
                )}
              </div>
              <div className="truncate text-lg font-black uppercase tracking-wider text-white sm:text-2xl">
                {isHeroAct ? hud.heroName : hud.mapName}
              </div>
              <div className="truncate text-[11px] font-medium text-slate-300 sm:text-xs">
                {isHeroAct ? `${hud.heroPerk} • ${hud.activeWeaponName}` : hud.mapSubtitle}
              </div>
            </div>

            <div className="hidden shrink-0 text-right sm:block">
              <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-slate-400">
                {isHeroAct ? 'LOCKING COMBAT CAMERA' : 'SURVEYING LANDMARKS'}
              </div>
              <div className="font-mono text-[11px] font-black text-amber-300">
                SPACE / ENTER TO SKIP
              </div>
            </div>
          </div>

          <div className="mx-auto mt-2.5 h-1 max-w-5xl overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-400 transition-[width] duration-75"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`mobile-safe-area pointer-events-none fixed inset-0 z-20 select-none overflow-hidden ${
        isCustomizingHud ? 'bg-[#040710]/35' : ''
      }`}
    >
      {/* Subtle Grid Lines When Customizing with Smart Adjust */}
      {isCustomizingHud && hudLayoutState.smartAdjust && (
        <div
          className="pointer-events-none fixed inset-0 opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.25) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      )}

      {/* Damage Vignette */}
      {hud.damageFlash > 0.02 && !isCustomizingHud && (
        <div
          className="fixed inset-0 border-[8px] border-rose-600/80 transition-opacity"
          style={{ opacity: hud.damageFlash }}
        />
      )}

      {/* 2x Holo / 4x ACOG / 8x Mil-Dot Sniper Tactical Scope Overlays */}
      {showMagnifiedScope && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          {effectiveScope === 2 && (
            <div className="relative flex h-[46vmin] w-[46vmin] items-center justify-center rounded-full border-[3px] border-slate-900/90 shadow-[0_0_0_9999px_rgba(3,7,18,0.45)]">
              <div className="h-14 w-14 rounded-full border border-emerald-400/80" />
              <div className="absolute h-1.5 w-1.5 rounded-full bg-rose-500" />
              <div className="absolute left-4 top-1/2 h-px w-7 bg-emerald-400/70" />
              <div className="absolute right-4 top-1/2 h-px w-7 bg-emerald-400/70" />
              <span className="absolute bottom-3 rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300">
                2× HOLO
              </span>
            </div>
          )}

          {effectiveScope === 4 && (
            <div className="relative flex h-[60vmin] w-[60vmin] items-center justify-center rounded-full border-4 border-slate-950 shadow-[0_0_0_9999px_rgba(3,7,18,0.72)]">
              <div className="absolute inset-x-0 top-1/2 h-px bg-amber-400/65" />
              <div className="absolute bottom-0 left-1/2 top-1/2 w-px bg-amber-400/65" />
              <div className="h-3 w-3 -translate-y-0.5 rotate-45 border-l-2 border-t-2 border-amber-400" />
              <div className="absolute left-1/2 top-[58%] h-0.5 w-5 -translate-x-1/2 bg-amber-400/80" />
              <div className="absolute left-1/2 top-[66%] h-0.5 w-3.5 -translate-x-1/2 bg-amber-400/70" />
              <span className="absolute bottom-4 rounded bg-slate-950/85 px-2 py-0.5 font-mono text-[9px] font-bold text-amber-300">
                4× ACOG
              </span>
            </div>
          )}

          {effectiveScope === 8 && (
            <div className="relative h-[74vmin] w-[74vmin] rounded-full border-[5px] border-slate-950 shadow-[0_0_0_9999px_rgba(2,6,16,0.92)]">
              <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-400/80" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-cyan-400/80" />
              {[-30, -20, -10, 10, 20, 30].map((pct) => (
                <React.Fragment key={pct}>
                  <div
                    className="absolute top-1/2 h-1.5 w-px -translate-y-1/2 bg-cyan-300"
                    style={{ left: `${50 + pct}%` }}
                  />
                  <div
                    className="absolute left-1/2 h-px w-1.5 -translate-x-1/2 bg-cyan-300"
                    style={{ top: `${50 + pct}%` }}
                  />
                </React.Fragment>
              ))}
              <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500" />
              <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded bg-slate-950/90 px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider text-cyan-300">
                8× MIL-DOT
              </span>
            </div>
          )}
        </div>
      )}

      {/* Center Crosshair & Hit Markers */}
      {canUseWeapon && !showMagnifiedScope && !isCustomizingHud && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative h-6 w-6">
            <div className="absolute left-1/2 top-0 h-1.5 w-0.5 -translate-x-1/2 bg-white/90" />
            <div className="absolute bottom-0 left-1/2 h-1.5 w-0.5 -translate-x-1/2 bg-white/90" />
            <div className="absolute left-0 top-1/2 h-0.5 w-1.5 -translate-y-1/2 bg-white/90" />
            <div className="absolute right-0 top-1/2 h-0.5 w-1.5 -translate-y-1/2 bg-white/90" />
            <div className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400" />
          </div>

          {(hud.hitmarkerKind === 'hit' || hud.hitmarkerKind === 'headshot') && (
            <div
              className={`absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 ${
                hud.hitmarkerKind === 'headshot' ? 'scale-125 border-rose-500' : 'border-amber-300'
              }`}
            />
          )}

          {hud.hitmarkerKind === 'vehicle_armor' && (
            <>
              <div className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-cyan-300" />
              <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white" />
              <span className="absolute left-1/2 top-7 -translate-x-1/2 whitespace-nowrap rounded bg-cyan-950/95 px-1.5 py-0.5 font-mono text-[8px] font-extrabold tracking-widest text-cyan-300">
                ARMOR PIERCE
              </span>
            </>
          )}

          {hud.hitmarkerKind === 'vehicle_chassis' && (
            <>
              <div className="absolute -left-2 -top-2 h-2.5 w-2.5 border-l-2 border-t-2 border-amber-400" />
              <div className="absolute -right-2 -top-2 h-2.5 w-2.5 border-r-2 border-t-2 border-amber-400" />
              <div className="absolute -bottom-2 -left-2 h-2.5 w-2.5 border-b-2 border-l-2 border-amber-400" />
              <div className="absolute -bottom-2 -right-2 h-2.5 w-2.5 border-b-2 border-r-2 border-amber-400" />
              <span className="absolute left-1/2 top-7 -translate-x-1/2 whitespace-nowrap rounded bg-slate-950/95 px-1.5 py-0.5 font-mono text-[8px] font-extrabold tracking-widest text-amber-300">
                CHASSIS HIT
              </span>
            </>
          )}
        </div>
      )}

      {/* Damage Popups */}
      {!isCustomizingHud &&
        damagePopups.map((p) => {
          const isArmor = p.kind === 'vehicle_armor';
          const isChassis = p.kind === 'vehicle_chassis';
          return (
            <div
              key={p.id}
              className={`fixed -translate-x-1/2 -translate-y-1/2 font-['Chakra_Petch'] font-bold tabular-nums ${
                isArmor
                  ? 'text-xs text-cyan-300'
                  : isChassis
                    ? 'text-xs text-amber-300'
                    : p.headshot
                      ? 'text-sm text-rose-400'
                      : 'text-xs text-amber-200'
              }`}
              style={{ left: p.screenX, top: p.screenY }}
            >
              {isArmor
                ? `ARMOR -${p.amount}`
                : isChassis
                  ? `CHASSIS -${p.amount}`
                  : p.headshot
                    ? `HS -${p.amount}`
                    : `-${p.amount}`}
            </div>
          );
        })}

      {/* ==================== TOP BAR (FREE FIRE STYLE) ==================== */}
      <div className="flex w-full items-start justify-between gap-1 p-1 sm:p-2">
        {/* Top-Left: Interactive Square Minimap + Tactical Micro-Tools + Squad Status Card */}
        <div className="flex flex-col gap-1">
          <div className="flex items-start gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onOpenTacticalMap}
              title="Open Full Tactical Map (M)"
              aria-label="Open Full Tactical Map"
              className="pointer-events-auto group relative overflow-hidden rounded border border-slate-400/60 bg-[#080e1c] shadow-lg transition hover:border-amber-400 active:scale-[0.98]"
            >
              <canvas
                ref={minimapRef}
                width={136}
                height={136}
                className="block h-[66px] w-[66px] sm:h-[92px] sm:w-[92px] md:h-[104px] md:w-[104px]"
              />
              <span className="pointer-events-none absolute bottom-0.5 right-0.5 flex items-center gap-0.5 rounded bg-black/75 px-1 py-0.5 font-mono text-[8px] font-bold text-amber-300 group-hover:text-amber-200">
                <Maximize2 className="h-2.5 w-2.5" />
                M
              </span>
            </button>

            {/* Vertical Micro-Buttons beside Minimap */}
            <div className="pointer-events-auto flex flex-col items-start gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white hover:border-amber-400"
                  aria-label="Toggle mute"
                >
                  {muted ? <VolumeX className="h-3 w-3 text-rose-400" /> : <Volume2 className="h-3 w-3" />}
                </button>
                <span className="hidden rounded bg-black/60 px-1.5 py-0.5 font-mono text-[8px] font-bold text-amber-300 tabular-nums sm:inline-block">
                  {compassLabel(hud.headingDeg)} {String(hud.headingDeg).padStart(3, '0')}°
                </span>
              </div>

              <VoiceRadioIndicator callsign={callsign} />

              <div className="flex items-center gap-1">
                {!hud.inVehicle && (
                  <button
                    type="button"
                    onClick={onToggleAutoSprint}
                    className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                      hud.autoSprintLocked
                        ? 'border-emerald-400 bg-emerald-500/35 text-emerald-200'
                        : 'border-white/25 bg-black/60 text-white hover:border-emerald-300'
                    }`}
                    aria-label="Toggle Auto-Sprint"
                    title={hud.autoSprintLocked ? 'Auto-Sprint Active' : 'Enable Auto-Sprint'}
                  >
                    <Footprints className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCallSupplyDrop}
                  disabled={hud.supplyDropCooldown > 0}
                  className={`flex h-6 items-center justify-center gap-0.5 rounded-full border px-1.5 font-mono text-[8px] font-bold tabular-nums transition ${
                    hud.supplyDropCooldown > 0
                      ? 'border-slate-600 bg-black/55 text-slate-400'
                      : 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/35'
                  }`}
                  aria-label="Call Tactical Airdrop Flare"
                  title={
                    hud.supplyDropCooldown > 0
                      ? `Supply Flare recharging (${hud.supplyDropCooldown}s)`
                      : 'Call Tactical Supply Drop'
                  }
                >
                  <PackageOpen className="h-3 w-3" />
                  {hud.supplyDropCooldown > 0 && <span>{hud.supplyDropCooldown}s</span>}
                </button>
                {!hud.inVehicle && (
                  <button
                    type="button"
                    onClick={() => setEmoteDrawerOpen((v) => !v)}
                    className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                      emoteDrawerOpen
                        ? 'border-amber-400 bg-amber-500/35 text-amber-200'
                        : 'border-white/25 bg-black/60 text-white'
                    }`}
                    aria-label="Emotes"
                    title="Emote (B)"
                  >
                    <Smile className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white"
                  aria-label="Fullscreen"
                >
                  {isFullscreen ? <Minimize2 className="h-3 w-3 text-cyan-300" /> : <Maximize2 className="h-3 w-3" />}
                </button>
              </div>
            </div>
          </div>

          {/* Compact Squad, Zone & Active Waypoint Status Card underneath Minimap */}
          <div className="w-[104px] rounded border border-white/15 bg-black/55 px-1.5 py-0.5 text-[8px] sm:w-[132px] sm:py-1">
            <div className="flex items-center justify-between font-bold text-slate-100">
              <span className="flex items-center gap-1 truncate">
                <span className="inline-block h-2 w-2 rounded-xs bg-cyan-400" />
                <span className="truncate">{callsign}</span>
              </span>
              <span className="text-emerald-300 tabular-nums">{hud.hp}</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[7.5px] font-semibold text-slate-300">
              <span className="truncate text-amber-300">{hud.sector}</span>
              {hud.mode !== 'OPENWORLD' && (
                <span className={hud.outsideZone ? 'text-rose-400' : 'text-cyan-300 tabular-nums'}>
                  {hud.zoneRadius}m
                </span>
              )}
            </div>
            {hud.waypointActive && (
              <div className="mt-0.5 flex items-center justify-between border-t border-white/10 pt-0.5 font-mono text-[7.5px] font-bold text-emerald-300 tabular-nums">
                <span className="flex items-center gap-0.5">
                  <MapPin className="h-2.5 w-2.5" />
                  PIN {compassLabel(hud.waypointBearingDeg)}
                </span>
                <span>{hud.waypointDistM}m</span>
              </div>
            )}
          </div>
        </div>

        {/* Top-Center: Clean Kill Feed + Toast + Weather */}
        <div className="hidden flex-col items-center gap-1 sm:flex">
          <div className="flex flex-col items-center gap-0.5">
            {killFeed.slice(-3).map((k) => (
              <div
                key={k.id}
                className="killfeed-entry rounded bg-black/45 px-2 py-0.5 text-[9px] font-semibold text-slate-100"
              >
                <span className={k.killer === 'YOU' ? 'text-amber-300' : 'text-slate-100'}>{k.killer}</span>{' '}
                <span className="text-rose-400">Eliminated</span>{' '}
                <span className="text-slate-200">{k.victim}</span>
                {k.headshot && <span className="ml-1 rounded bg-rose-500/30 px-1 text-[8px] text-rose-200">HS</span>}
              </div>
            ))}
          </div>

          {toastMessage && (
            <div className="rounded border border-amber-400/50 bg-[#080e1c]/92 px-2.5 py-0.5 text-[9px] font-bold tracking-wider text-amber-300 shadow-lg">
              {toastMessage}
            </div>
          )}
        </div>

        {/* Top-Right: Alive | Kills | Coins | HUD Customizer | Settings | Pause */}
        <div className="pointer-events-auto flex flex-col items-end gap-1">
          <div className="flex items-center gap-1 rounded border border-white/15 bg-black/55 px-1 py-0.5 text-[8px] font-bold text-white shadow sm:px-1.5 sm:text-[9px]">
            <span className="hidden items-center gap-1 text-amber-300 tabular-nums sm:flex">
              <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
              {gold}
            </span>
            <span className="hidden text-slate-600 sm:inline">|</span>
            <span className="tabular-nums">
              A:<strong className="text-emerald-400">{hud.alive}</strong>
            </span>
            <span className="text-slate-600">|</span>
            <span className="tabular-nums">
              K:<strong className="text-rose-400">{hud.kills}</strong>
            </span>
            <span className="text-slate-600">|</span>
            <span
              className={`font-mono text-[8px] tabular-nums ${
                hud.liveFps >= 55 ? 'text-emerald-300' : hud.liveFps >= 28 ? 'text-amber-300' : 'text-rose-400'
              }`}
              title={`Target: ${hud.fpsTarget} FPS`}
            >
              {hud.liveFps}FPS
            </span>
            <span className={`hidden items-center gap-0.5 rounded border px-1 text-[8px] sm:flex ${weatherBadge.cls}`}>
              {weatherBadge.icon}
              {weatherBadge.label}
            </span>
            <button
              type="button"
              onClick={onOpenHudEditor}
              title="Customize HUD Controls"
              aria-label="Customize HUD"
              className={`ml-0.5 rounded p-1 transition ${
                isCustomizingHud ? 'bg-amber-400 text-slate-950' : 'text-amber-300 hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={onToggleTouchControls}
              className={`rounded p-1 ${touchControlsVisible ? 'text-cyan-300' : 'text-slate-500'}`}
              aria-label="Toggle touch controls"
              title="Toggle Touch Controls"
            >
              <Gamepad2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded p-1 text-slate-200 hover:text-amber-300"
              aria-label="Settings"
              title="Settings"
            >
              <Settings className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              className="rounded p-1 text-slate-200 hover:text-white"
              aria-label="Pause"
            >
              <Pause className="h-3 w-3" />
            </button>
          </div>

          {/* Quick Emotes Strip */}
          {emoteDrawerOpen && !hud.inVehicle && (
            <div className="flex flex-wrap justify-end gap-1 rounded border border-amber-400/50 bg-[#080e1c]/95 p-1 shadow-xl">
              {equippedEmotes.map((emId) => {
                const em = EMOTES.find((e) => e.id === emId) || EMOTES[0];
                return (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => {
                      onTriggerEmote(em.id);
                      setEmoteDrawerOpen(false);
                    }}
                    className="rounded border border-slate-700 bg-[#111c33] px-1.5 py-0.5 text-[8px] font-bold text-amber-200 hover:border-amber-400"
                  >
                    {em.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 15-Second Matchmaking / Staging Lobby Countdown Banner */}
      {hud.matchStage === 'staging' && !isCustomizingHud && (
        <div className="pointer-events-auto fixed left-1/2 top-11 z-30 flex w-[92vw] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-lg border border-amber-400/75 bg-[#080e1c]/95 px-3 py-2 shadow-2xl sm:top-14">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-md border border-amber-400/70 bg-amber-500/20 font-['Chakra_Petch'] leading-none">
              <span className="text-lg font-black text-amber-300 tabular-nums">
                {String(Math.max(0, hud.stageCountdown)).padStart(2, '0')}
              </span>
              <span className="text-[7px] font-bold tracking-widest text-amber-200">SEC</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 font-['Chakra_Petch'] text-[10px] font-extrabold tracking-[0.14em] text-amber-300 sm:text-xs">
                <Plane className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                <span className="truncate">LOBBY / MATCHMAKING STAGE</span>
              </div>
              <div className="truncate text-[9px] text-slate-200 sm:text-[10px]">
                All {hud.alive} heroes &amp; bots jump from plane over <strong className="text-cyan-300">{hud.sector}</strong>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkipStaging}
            className="shrink-0 rounded-md border border-amber-200 bg-gradient-to-b from-amber-300 to-amber-500 px-2.5 py-1.5 font-['Chakra_Petch'] text-[10px] font-black tracking-wider text-slate-950 shadow transition hover:brightness-105 active:scale-95"
          >
            JUMP NOW
          </button>
        </div>
      )}

      {/* Skydive & Parachute Altitude Drop HUD */}
      {isAirborneDrop && !isCustomizingHud && (
        <div className="pointer-events-auto fixed left-1/2 top-11 z-30 flex flex-col items-center gap-1.5 -translate-x-1/2 sm:top-14">
          <div className="flex items-center gap-2.5 rounded-lg border border-cyan-400/75 bg-[#071020]/94 px-3 py-1.5 shadow-2xl">
            <Wind className="h-4 w-4 text-cyan-300" />
            <div className="leading-tight">
              <div className="font-['Chakra_Petch'] text-[10px] font-extrabold tracking-[0.14em] text-cyan-200 sm:text-xs">
                {hud.parachuteOpen ? 'PARACHUTE OPEN • STEER TO LAND' : 'SKYDIVE FREEFALL • ALL HEROES JUMPING'}
              </div>
              <div className="mt-0.5 flex items-center gap-2 font-mono text-[9px] text-slate-300 tabular-nums">
                <span>ALT <strong className="text-amber-300">{hud.dropAltitudeM}m</strong></span>
                <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                  <span
                    className="block h-full bg-cyan-400 transition-all"
                    style={{ width: `${Math.max(4, Math.min(100, Math.round((hud.dropAltitudeM / 115) * 100)))}%` }}
                  />
                </span>
              </div>
            </div>
            {!hud.parachuteOpen && (
              <button
                type="button"
                onClick={onDeployParachute}
                className="rounded-md border border-cyan-200 bg-cyan-400 px-2.5 py-1.5 font-['Chakra_Petch'] text-[10px] font-black tracking-wider text-slate-950 shadow active:scale-95"
              >
                OPEN CHUTE
              </button>
            )}
          </div>
        </div>
      )}

      {/* Killstreak Banner */}
      {activeKillstreak && !isCustomizingHud && (
        <div
          key={activeKillstreak.id}
          className="killstreak-banner pointer-events-none fixed left-1/2 top-11 z-30 flex flex-col items-center rounded border bg-[#080e1c]/95 px-3.5 py-1 shadow-2xl"
          style={{ borderColor: activeKillstreak.accentHex }}
        >
          <span
            className="font-['Chakra_Petch'] text-sm font-extrabold tracking-[0.16em]"
            style={{ color: activeKillstreak.accentHex }}
          >
            {activeKillstreak.label}
          </span>
          <span className="font-mono text-[8px] font-bold tracking-widest text-slate-300 tabular-nums">
            {activeKillstreak.kills} ELIMS
          </span>
        </div>
      )}

      {/* Dynamic Field Event Banner */}
      {liveDispatch && !isCustomizingHud && (
        <div className="pointer-events-auto fixed left-1/2 top-11 z-30 w-64 max-w-[calc(100vw-24px)] -translate-x-1/2 rounded border border-amber-400/55 bg-[#080e1c]/95 p-2 shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div className="font-['Chakra_Petch'] text-[10px] font-bold tracking-wider text-amber-300">
              {liveDispatch.headline}
            </div>
            <button
              type="button"
              onClick={onDismissDispatch}
              className="rounded p-0.5 text-slate-400 hover:text-white"
              aria-label="Dismiss event"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <p className="mt-0.5 text-[9px] leading-snug text-slate-200">{liveDispatch.transmission}</p>
          <div className="mt-1.5 grid grid-cols-2 gap-1">
            {liveDispatch.choices.slice(0, 2).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onApplyChoice(ch)}
                className="rounded border border-slate-700 bg-[#111c33] px-1.5 py-1 text-left text-[9px] font-bold text-amber-200 active:scale-95"
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== CUSTOMIZABLE HUD SLOTS (FREE FIRE LAYOUT) ==================== */}
      {/* 1. Main Weapon Box (Top-Right: Active Weapon + 3 Sub-Slots + Scope Selector) */}
      {renderSlotWrapper(
        'weaponBox',
        <div className="flex flex-col items-end gap-1">
          <div className="w-[144px] overflow-hidden rounded border border-white/20 bg-[#070b14]/82 sm:w-[178px] md:w-[196px]">
            {/* Top active weapon strip */}
            <button
              type="button"
              onClick={() => {
                if (!isCustomizingHud) onSwitchWeapon((hud.weaponIdx + 1) % 3);
              }}
              className="flex w-full items-center justify-between px-2 py-1 text-left"
            >
              <div>
                <div className="font-['Chakra_Petch'] text-sm font-extrabold leading-none text-white tabular-nums">
                  {hud.isMeleeWeapon ? (
                    <span className="text-xs text-emerald-300">MELEE</span>
                  ) : hud.reloading ? (
                    <span className="text-[11px] text-amber-300">RELOAD...</span>
                  ) : (
                    <>
                      {hud.ammo}
                      <span className="text-[10px] font-normal text-slate-300">/{hud.reserve}</span>
                    </>
                  )}
                </div>
                <div className="mt-0.5 max-w-[82px] truncate text-[8px] font-bold text-amber-300">
                  {hud.activeWeaponName}
                </div>
              </div>
              <RifleGlyph className="h-5 w-16 text-white/95" />
            </button>
            <div className="h-[2px] w-full bg-white/85" />

            {/* 3 Weapon Slots */}
            <div className="grid grid-cols-3 divide-x divide-white/15 border-t border-white/15">
              {hud.weaponNames.map((wName, idx) => {
                const active = hud.weaponIdx === idx;
                return (
                  <button
                    key={`${idx}-${wName}`}
                    type="button"
                    onClick={() => {
                      if (!isCustomizingHud) onSwitchWeapon(idx);
                    }}
                    className={`flex flex-col items-center justify-between px-1 py-1 text-center transition ${
                      active ? 'bg-amber-400/25' : 'bg-black/35 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex h-4 items-center justify-center text-white/90">
                      {idx === 0 ? (
                        <RifleGlyph className="h-3.5 w-9" />
                      ) : idx === 1 ? (
                        <PistolGlyph className="h-3.5 w-6" />
                      ) : (
                        <span className="font-mono text-[11px] font-bold">∞</span>
                      )}
                    </div>
                    <div className="w-full truncate text-[7px] font-bold text-slate-200">{wName}</div>
                    <div className={`mt-0.5 h-[2px] w-full ${active ? 'bg-amber-400' : 'bg-white/35'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1x / 2x / 4x / 8x Scope Pill right under Weapon Box */}
          {canUseWeapon && !hud.isMeleeWeapon && (
            <div className="flex items-center gap-0.5 rounded border border-white/20 bg-black/55 p-0.5">
              {([1, 2, 4, 8] as ScopeZoom[]).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => {
                    if (!isCustomizingHud) onSetScope(z);
                  }}
                  className={`rounded px-1.5 py-0.5 font-mono text-[8.5px] font-bold transition ${
                    hud.scopeZoom === z ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {z}x
                </button>
              ))}
            </div>
          )}
        </div>,
        { applyGlobalScale: false, zClass: 'z-20' }
      )}

      {/* 2. Bottom-Center Compact EP + Armor + HP Dual Bar + Helmet/Vest/Bag Micro Badges */}
      {renderSlotWrapper(
        'hpBar',
        <div className="flex items-end gap-1.5">
          {/* Helmet / Armor / Bag tiny status badges */}
          <div className="flex items-center gap-1 rounded border border-white/15 bg-black/55 px-1.5 py-1 text-[8px] font-bold text-amber-300">
            <Shield className="h-2.5 w-2.5 text-cyan-300" />
            <span className="text-cyan-200 tabular-nums">{hud.armorHp}</span>
            <span className="text-slate-500">•</span>
            <span className="tabular-nums">H{hud.helmetLevel}</span>
            <span className="text-slate-500">•</span>
            <span className="tabular-nums">B{hud.bagLevel}</span>
          </div>

          <div className="w-32 rounded bg-black/50 px-2 py-1 sm:w-44 md:w-52">
            <div className="mb-0.5 flex items-center justify-between font-mono text-[8px] font-bold tabular-nums">
              <span className="text-amber-300">EP {hud.ep}/{hud.maxEp}</span>
              <span className="text-white">
                HP {hud.hp}/{hud.maxHp}
              </span>
            </div>
            {/* Gold EP line */}
            <div className="mb-1 h-1 w-full overflow-hidden rounded-full bg-white/20">
              <div className="h-full bg-amber-400 transition-all" style={{ width: `${epPct}%` }} />
            </div>
            {/* White/Emerald HP line */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className={`h-full transition-all ${hpPct > 35 ? 'bg-white' : 'bg-rose-500'}`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>
        </div>,
        { applyGlobalScale: false, zClass: 'z-20' }
      )}

      {/* Touch & Interactive Controls */}
      {(touchControlsVisible || isCustomizingHud) && (
        <>
          {/* 3. Virtual Movement Joystick */}
          {(!isVehiclePassenger || isCustomizingHud) &&
            renderSlotWrapper(
              'joystick',
              <div
                onTouchStart={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  const t = e.changedTouches[0];
                  const rect = e.currentTarget.getBoundingClientRect();
                  joyOriginRef.current = {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                    touchId: t.identifier,
                  };
                  updateJoystick(t.clientX, t.clientY);
                }}
                onTouchMove={(e) => {
                  if (isCustomizingHud || !joyOriginRef.current) return;
                  e.stopPropagation();
                  for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === joyOriginRef.current.touchId) {
                      updateJoystick(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
                      break;
                    }
                  }
                }}
                onTouchEnd={(e) => {
                  if (isCustomizingHud || !joyOriginRef.current) return;
                  e.stopPropagation();
                  for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === joyOriginRef.current.touchId) {
                      resetJoystick();
                      break;
                    }
                  }
                }}
                onTouchCancel={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  resetJoystick();
                }}
                onMouseDown={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  const rect = e.currentTarget.getBoundingClientRect();
                  joyOriginRef.current = {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                    touchId: -1,
                  };
                  updateJoystick(e.clientX, e.clientY);
                }}
                onMouseMove={(e) => {
                  if (!isCustomizingHud && joyOriginRef.current?.touchId === -1) {
                    e.stopPropagation();
                    updateJoystick(e.clientX, e.clientY);
                  }
                }}
                onMouseUp={(e) => {
                  if (!isCustomizingHud && joyOriginRef.current?.touchId === -1) {
                    e.stopPropagation();
                    resetJoystick();
                  }
                }}
                onMouseLeave={() => {
                  if (!isCustomizingHud && joyOriginRef.current?.touchId === -1) resetJoystick();
                }}
                className="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/30 bg-black/30 shadow-lg touch-none"
              >
                <div className="pointer-events-none absolute top-1.5 h-1.5 w-1.5 rounded-full bg-white/50" />
                <div className="pointer-events-none absolute bottom-1.5 h-1.5 w-1.5 rounded-full bg-white/50" />
                <div className="pointer-events-none absolute left-1.5 h-1.5 w-1.5 rounded-full bg-white/50" />
                <div className="pointer-events-none absolute right-1.5 h-1.5 w-1.5 rounded-full bg-white/50" />
                <div
                  className="pointer-events-none flex h-10 w-10 items-center justify-center rounded-full border border-white/55 bg-white/25 text-[8px] font-bold text-white shadow"
                  style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
                >
                  {hud.isFlyingVehicle ? 'FLY' : hud.isWaterVehicle ? 'SAIL' : hud.inVehicle ? 'DRV' : ''}
                </div>
              </div>
            )}

          {/* 4. Working Backpack Button (Opens Tactical Inventory & Ground Gun Pickup Drawer) */}
          {renderSlotWrapper(
            'backpack',
            <button
              type="button"
              onClick={() => {
                if (!isCustomizingHud) setBackpackOpen((v) => !v);
              }}
              aria-label="Open Tactical Backpack"
              title="Backpack (TAB / I)"
              className={`relative flex h-11 w-11 items-center justify-center rounded-full border shadow active:scale-95 ${
                backpackOpen && !isCustomizingHud
                  ? 'border-amber-400 bg-amber-500/35 text-amber-200'
                  : hud.nearbyLoot.length > 0 && !isCustomizingHud
                    ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200'
                    : 'border-white/30 bg-black/40 text-white'
              }`}
            >
              <Backpack className="h-5 w-5" />
              <span className="absolute -bottom-0.5 rounded bg-slate-950/95 px-1 font-mono text-[7px] font-bold text-amber-300 tabular-nums">
                {bagPct}%
              </span>
              {hud.nearbyLoot.length > 0 && !isCustomizingHud && (
                <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-cyan-400 px-0.5 font-mono text-[7.5px] font-black text-slate-950">
                  {hud.nearbyLoot.length}
                </span>
              )}
            </button>
          )}

          {/* 5. Sprint / Auto-Run Button */}
          {(!hud.inVehicle || isCustomizingHud) &&
            renderSlotWrapper(
              'sprint',
              <button
                type="button"
                onClick={handleToggleSprintLock}
                aria-label="Sprint"
                className={`flex h-11 w-11 items-center justify-center rounded-full border shadow active:scale-95 ${
                  sprintLocked
                    ? 'border-amber-400 bg-amber-500/35 text-amber-200'
                    : 'border-white/30 bg-black/35 text-white'
                }`}
              >
                <Footprints className="h-5 w-5" />
              </button>
            )}

          {/* 6. Left Secondary Fire Button */}
          {(leftFireButton || isCustomizingHud) &&
            (canUseWeapon || isCustomizingHud) &&
            renderSlotWrapper(
              'leftFire',
              <button
                type="button"
                onTouchStart={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(true);
                  onMobileFire(true);
                }}
                onTouchEnd={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(false);
                  onMobileFire(false);
                }}
                onTouchCancel={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(false);
                  onMobileFire(false);
                }}
                onMouseDown={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(true);
                  onMobileFire(true);
                }}
                onMouseUp={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(false);
                  onMobileFire(false);
                }}
                onMouseLeave={() => {
                  if (!isCustomizingHud && firingPressed) {
                    setFiringPressed(false);
                    onMobileFire(false);
                  }
                }}
                aria-label="Left Fire"
                className={`flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-lg ${
                  firingPressed
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : 'border-white/35 bg-black/40 text-white'
                }`}
              >
                <BulletGlyph className="h-6 w-6" />
              </button>
            )}

          {/* 7. Gloo Wall / Tactical Utility Button */}
          {(!hud.inVehicle || isCustomizingHud) &&
            renderSlotWrapper(
              'gloo',
              <button
                type="button"
                onClick={() => {
                  if (!isCustomizingHud) onDeployGloo();
                }}
                disabled={!isCustomizingHud && hud.glooWalls <= 0}
                aria-label="Deploy Gloo Wall"
                className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/35 bg-black/40 text-cyan-200 shadow-lg active:scale-95 disabled:opacity-45"
              >
                <Shield className="h-5 w-5" />
                <span className="absolute -bottom-0.5 right-0 rounded-full bg-slate-950/90 px-1 font-mono text-[8px] font-extrabold text-cyan-300 tabular-nums">
                  {hud.glooWalls}
                </span>
              </button>
            )}

          {/* 8. Medkit Quick Heal Button */}
          {renderSlotWrapper(
            'medkit',
            <button
              type="button"
              onClick={() => {
                if (!isCustomizingHud) onMedkit();
              }}
              disabled={!isCustomizingHud && (hud.medkits <= 0 || hud.hp >= hud.maxHp)}
              aria-label="Use Medkit"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-black/40 text-emerald-300 shadow-lg active:scale-95 disabled:opacity-45"
            >
              <Heart className="h-4 w-4 fill-emerald-400/75" />
              <span className="absolute -bottom-0.5 right-0 rounded-full bg-slate-950/90 px-1 font-mono text-[8px] font-extrabold text-white tabular-nums">
                {hud.medkits}
              </span>
            </button>
          )}

          {/* 9. Main Right-Thumb Fire / Vehicle Turbo Button */}
          {renderSlotWrapper(
            'fire',
            isVehicleDriver && !isCustomizingHud ? (
              <button
                type="button"
                onClick={onJumpOrSpecial}
                className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-cyan-300 bg-cyan-500/80 font-['Chakra_Petch'] text-[10px] font-extrabold text-slate-950 shadow-xl active:scale-95"
              >
                TURBO
              </button>
            ) : (
              <button
                type="button"
                onTouchStart={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(true);
                  onMobileFire(true);
                }}
                onTouchEnd={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(false);
                  onMobileFire(false);
                }}
                onTouchCancel={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(false);
                  onMobileFire(false);
                }}
                onMouseDown={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(true);
                  onMobileFire(true);
                }}
                onMouseUp={(e) => {
                  if (isCustomizingHud) return;
                  e.stopPropagation();
                  setFiringPressed(false);
                  onMobileFire(false);
                }}
                onMouseLeave={() => {
                  if (!isCustomizingHud && firingPressed) {
                    setFiringPressed(false);
                    onMobileFire(false);
                  }
                }}
                aria-label="Main Fire"
                className={`flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-xl transition ${
                  firingPressed
                    ? 'scale-95 border-amber-200 bg-amber-400 text-slate-950'
                    : 'border-white/45 bg-black/40 text-white'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/10">
                  <BulletGlyph className="h-6 w-6" />
                </div>
              </button>
            )
          )}

          {/* 10. Scope / ADS Crosshair Button */}
          {((canUseWeapon && !hud.isMeleeWeapon) || isCustomizingHud) &&
            renderSlotWrapper(
              'scope',
              <button
                type="button"
                onClick={() => {
                  if (!isCustomizingHud) onToggleAds();
                }}
                aria-label="Scope / Aim"
                className={`flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-lg transition ${
                  hud.ads && !isCustomizingHud
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : 'border-white/35 bg-black/40 text-white'
                }`}
              >
                <Crosshair className="h-5 w-5" />
              </button>
            )}

          {/* 11. Reload Button */}
          {((canUseWeapon && !hud.isMeleeWeapon) || isCustomizingHud) &&
            renderSlotWrapper(
              'reload',
              <button
                type="button"
                onClick={() => {
                  if (!isCustomizingHud) onReload();
                }}
                aria-label="Reload"
                title="Reload (R)"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white shadow active:scale-95"
              >
                <RotateCw className={`h-4 w-4 ${hud.reloading ? 'animate-spin text-amber-300' : ''}`} />
              </button>
            )}

          {/* 12. Jump / Special Button (or Fly Altitude UP/DOWN) */}
          {(!isVehiclePassenger || isCustomizingHud) &&
            renderSlotWrapper(
              'jump',
              isVehicleDriver && hud.isFlyingVehicle && !isCustomizingHud ? (
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      onMobileAltitude('up');
                    }}
                    onTouchEnd={(e) => {
                      e.stopPropagation();
                      onMobileAltitude('none');
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onMobileAltitude('up');
                    }}
                    onMouseUp={(e) => {
                      e.stopPropagation();
                      onMobileAltitude('none');
                    }}
                    onMouseLeave={() => onMobileAltitude('none')}
                    className="flex h-9 w-10 items-center justify-center rounded-full border border-cyan-300 bg-cyan-500/80 text-slate-950"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onTouchStart={(e) => {
                      e.stopPropagation();
                      onMobileAltitude('down');
                    }}
                    onTouchEnd={(e) => {
                      e.stopPropagation();
                      onMobileAltitude('none');
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onMobileAltitude('down');
                    }}
                    onMouseUp={(e) => {
                      e.stopPropagation();
                      onMobileAltitude('none');
                    }}
                    onMouseLeave={() => onMobileAltitude('none')}
                    className="flex h-9 w-10 items-center justify-center rounded-full border border-white/40 bg-black/55 text-white"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!isCustomizingHud) onJumpOrSpecial();
                  }}
                  onTouchStart={(e) => {
                    if (!isCustomizingHud && hud.inVehicle && !hud.isFlyingVehicle && !hud.isWaterVehicle) {
                      e.stopPropagation();
                      onMobileHandbrake(true);
                    }
                  }}
                  onTouchEnd={() => onMobileHandbrake(false)}
                  onMouseDown={() => {
                    if (!isCustomizingHud && hud.inVehicle && !hud.isFlyingVehicle && !hud.isWaterVehicle) {
                      onMobileHandbrake(true);
                    }
                  }}
                  onMouseUp={() => onMobileHandbrake(false)}
                  onMouseLeave={() => onMobileHandbrake(false)}
                  aria-label={hud.inVehicle ? 'Drift or Boost' : 'Jump'}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-black/40 text-[9px] font-bold text-white shadow active:scale-95"
                >
                  {hud.inVehicle ? (!hud.isFlyingVehicle && !hud.isWaterVehicle ? 'DRIFT' : 'BST') : 'JUMP'}
                </button>
              )
            )}

          {/* 13. Crouch Button */}
          {(!hud.inVehicle || isCustomizingHud) &&
            renderSlotWrapper(
              'crouch',
              <button
                type="button"
                onClick={() => {
                  if (!isCustomizingHud) onCycleStance('CROUCH');
                }}
                aria-label="Crouch"
                className={`flex h-11 w-11 items-center justify-center rounded-full border text-[8.5px] font-bold shadow active:scale-95 ${
                  hud.stance === 'CROUCH' && !isCustomizingHud
                    ? 'border-amber-400 bg-amber-500/35 text-amber-200'
                    : 'border-white/35 bg-black/40 text-white'
                }`}
              >
                CROUCH
              </button>
            )}

          {/* 14. Prone Button */}
          {(!hud.inVehicle || isCustomizingHud) &&
            renderSlotWrapper(
              'prone',
              <button
                type="button"
                onClick={() => {
                  if (!isCustomizingHud) onCycleStance('PRONE');
                }}
                aria-label="Prone"
                className={`flex h-10 w-10 items-center justify-center rounded-full border text-[8px] font-bold shadow active:scale-95 ${
                  hud.stance === 'PRONE' && !isCustomizingHud
                    ? 'border-amber-400 bg-amber-500/35 text-amber-200'
                    : 'border-white/35 bg-black/40 text-white'
                }`}
              >
                PRONE
              </button>
            )}

          {/* 15. Tactical Lift / Jet-Ascend Button */}
          {(!isVehiclePassenger || isCustomizingHud) &&
            renderSlotWrapper(
              'lift',
              <button
                type="button"
                onClick={() => {
                  if (!isCustomizingHud) onTriggerLift();
                }}
                aria-label="Tactical Lift"
                title="Tactical Lift / Jet-Ascend (Key L)"
                className={`relative flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 shadow-xl transition active:scale-95 ${
                  hud.matchStage === 'skydive' && !isCustomizingHud
                    ? 'border-cyan-200 bg-cyan-400 text-slate-950'
                    : hud.nearLiftPad && !isCustomizingHud
                      ? 'border-cyan-300 bg-cyan-500/85 text-slate-950'
                      : hud.liftCooldown > 0 && !isCustomizingHud
                        ? 'border-slate-600 bg-black/55 text-slate-400'
                        : 'border-sky-400/80 bg-[#071426]/80 text-sky-200 hover:border-sky-300'
                }`}
              >
                <Rocket className="h-4 w-4" />
                <span className="mt-0.5 font-['Chakra_Petch'] text-[7.5px] font-extrabold leading-none tracking-wider">
                  {hud.matchStage === 'skydive' && !isCustomizingHud
                    ? 'CHUTE'
                    : hud.liftCooldown > 0 && !isCustomizingHud
                      ? `${hud.liftCooldown.toFixed(1)}s`
                      : hud.nearLiftPad && !isCustomizingHud
                        ? 'SUPER'
                        : 'LIFT'}
                </span>
              </button>
            )}
        </>
      )}

      {/* Vehicle Multi-Seat Panel + Camera View + Horn Controls */}
      {hud.inVehicle && !isCustomizingHud && (
        <div className="pointer-events-auto fixed bottom-14 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1 sm:bottom-16">
          <div className="flex flex-wrap items-center justify-center gap-1 rounded border border-slate-700 bg-[#080e1c]/94 px-1.5 py-0.5 shadow-xl">
            <span className="flex items-center gap-1 pr-1 font-mono text-[9px] font-bold text-cyan-300">
              {hud.speedKmh} KM/H
              {hud.isFlyingVehicle && <span className="text-amber-300">• {hud.altitudeM}m</span>}
              {hud.vehicleOnRail && <TrainFront className="h-3 w-3 text-amber-300" />}
            </span>
            {hud.vehicleSeats.map((s) => (
              <button
                key={s.index}
                type="button"
                onClick={() => onSwitchSeat(s.index)}
                className={`rounded border px-1.5 py-0.5 font-['Chakra_Petch'] text-[8px] font-bold tracking-wider sm:text-[9px] ${
                  s.isPlayer
                    ? s.role === 'DRIVER'
                      ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                      : 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                    : s.occupant
                      ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-[#0f172a] text-slate-400'
                }`}
              >
                S{s.index + 1} {s.role === 'DRIVER' ? 'DRV' : 'PSG'}
                {s.occupant ? `·${s.occupant}` : ''}
              </button>
            ))}
            <button
              type="button"
              onClick={onBoardSquad}
              className="flex items-center gap-0.5 rounded border border-cyan-400/55 bg-cyan-500/15 px-1.5 py-0.5 text-[8px] font-bold text-cyan-200"
            >
              <Users className="h-2.5 w-2.5" />
              +SQUAD
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onCycleVehicleCam}
              className="flex items-center gap-1 rounded border border-cyan-400/65 bg-[#080e1c]/94 px-2 py-1 text-[9px] font-bold text-cyan-200"
            >
              <Camera className="h-3 w-3" />
              {hud.vehicleCamMode === 'orbit' ? '360°' : hud.vehicleCamMode.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={onVehicleHorn}
              className="flex items-center gap-1 rounded border border-amber-400/65 bg-[#080e1c]/94 px-2 py-1 text-[9px] font-bold text-amber-300"
            >
              <Megaphone className="h-3 w-3" />
              HORN
            </button>
            <button
              type="button"
              onClick={onToggleVehicle}
              className="flex items-center gap-1 rounded border border-rose-400/65 bg-[#080e1c]/94 px-2 py-1 text-[9px] font-bold text-rose-300"
            >
              <Truck className="h-3 w-3" />
              EXIT
            </button>
          </div>
        </div>
      )}

      {/* Center-Bottom Context Prompts: Quick Ground Gun Pickups, Loot Chest & Enter Vehicle */}
      {!hud.inVehicle && !isCustomizingHud && !backpackOpen && (hud.nearbyLoot.length > 0 || hud.nearbyLootPrompt || hud.interactPrompt) && (
        <div className="pointer-events-auto fixed bottom-16 left-1/2 z-30 flex max-w-[92vw] -translate-x-1/2 flex-col items-center gap-1 sm:bottom-20">
          {/* Instant 1-Tap Ground Guns & Nearby Loot Strip */}
          {hud.nearbyLoot.length > 0 && (
            <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
              {hud.nearbyLoot.slice(0, 3).map((item) => {
                const isGun = item.kind === 'weapon';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onPickupGroundItem(item.id)}
                    className={`flex items-center gap-1.5 rounded border px-2 py-1 text-left shadow-lg transition active:scale-95 ${
                      isGun
                        ? 'border-amber-400/85 bg-[#120e07]/95 text-amber-200 hover:border-amber-300'
                        : 'border-cyan-400/75 bg-[#071120]/95 text-cyan-200 hover:border-cyan-300'
                    }`}
                  >
                    <PackageOpen className={`h-3 w-3 shrink-0 ${isGun ? 'text-amber-300' : 'text-cyan-300'}`} />
                    <div className="leading-tight">
                      <div className="max-w-[125px] truncate font-['Chakra_Petch'] text-[9px] font-extrabold tracking-wide">
                        {isGun ? `EQUIP ${item.label}` : item.label}
                      </div>
                      <div className="font-mono text-[7.5px] opacity-80">
                        {isGun && item.damage ? `${item.category || 'GUN'} • DMG ${item.damage} • ` : ''}
                        {item.dist}m
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {hud.nearbyLootPrompt && (
              <button
                type="button"
                onClick={onInteractLoot}
                className="flex items-center gap-1 rounded border border-cyan-400/80 bg-[#080e1c]/95 px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-cyan-200 shadow-lg active:scale-95"
              >
                <PackageOpen className="h-3.5 w-3.5 text-cyan-300" />
                {hud.nearbyLootPrompt}
              </button>
            )}
            {hud.interactPrompt && (
              <button
                type="button"
                onClick={onToggleVehicle}
                className="flex items-center gap-1 rounded border border-amber-400/80 bg-[#080e1c]/95 px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-amber-300 shadow-lg active:scale-95"
              >
                <Truck className="h-3.5 w-3.5" />
                DRIVE {hud.interactPrompt.replace('[F] DRIVE ', '')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== WORKING INTERACTIVE TACTICAL BACKPACK MODAL ==================== */}
      {backpackOpen && !isCustomizingHud && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#040812]/80 p-2 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tactical Backpack Inventory"
          onClick={() => setBackpackOpen(false)}
        >
          <div
            className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-amber-400/60 bg-[#080e1c] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0c1426] px-3 py-2">
              <div className="flex items-center gap-2">
                <Backpack className="h-4 w-4 text-amber-400" />
                <span className="font-['Chakra_Petch'] text-xs font-extrabold tracking-[0.14em] text-amber-300 sm:text-sm">
                  TACTICAL BACKPACK • LV.{hud.bagLevel}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold text-slate-300 tabular-nums">
                    CAPACITY {hud.bagUsed}/{hud.bagMax}
                  </span>
                  <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all ${bagPct > 85 ? 'bg-rose-400' : 'bg-amber-400'}`}
                      style={{ width: `${bagPct}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBackpackOpen(false)}
                  aria-label="Close Backpack"
                  className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:border-amber-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 3-Column Responsive Body: Ground Guns/Loot | Consumables | Equipped Weapons */}
            <div className="grid gap-2.5 overflow-y-auto p-2.5 sm:grid-cols-3 sm:p-3">
              {/* Column 1: Nearby Ground Guns & Loot */}
              <div className="flex flex-col gap-1.5 rounded-md border border-slate-800 bg-[#0a1120] p-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-['Chakra_Petch'] text-[10px] font-bold tracking-wider text-cyan-300">
                    GROUND LOOT &amp; GUNS ({hud.nearbyLoot.length})
                  </span>
                  <span className="text-[8px] text-slate-400">TAP TO PICK UP</span>
                </div>

                {hud.nearbyLoot.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded border border-dashed border-slate-800 px-2 py-5 text-center text-[10px] text-slate-400">
                    <PackageOpen className="mb-1 h-5 w-5 text-slate-600" />
                    Walk near guns, ammo or supply drops on the map to pick them up here.
                  </div>
                ) : (
                  <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-0.5">
                    {hud.nearbyLoot.map((item) => {
                      const isGun = item.kind === 'weapon';
                      return (
                        <div
                          key={item.id}
                          className={`rounded border p-1.5 ${
                            isGun
                              ? 'border-amber-500/45 bg-amber-950/20'
                              : 'border-slate-700/80 bg-[#0f172a]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-['Chakra_Petch'] text-[10px] font-bold text-white">
                              {item.label}
                            </span>
                            <span className="shrink-0 font-mono text-[8px] text-slate-400">{item.dist}m</span>
                          </div>
                          {isGun && (
                            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[8px] text-amber-300">
                              <span>{item.category}</span>
                              {item.damage && <span>• DMG {item.damage}</span>}
                              {item.rarity && <span className="text-cyan-300">• {item.rarity}</span>}
                            </div>
                          )}
                          <div className="mt-1.5 flex items-center gap-1">
                            {isGun ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onPickupGroundItem(item.id, 0)}
                                  className="flex-1 rounded bg-amber-400 py-1 font-['Chakra_Petch'] text-[9px] font-extrabold text-slate-950 active:scale-95"
                                >
                                  SLOT 1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onPickupGroundItem(item.id, 1)}
                                  className="flex-1 rounded border border-amber-400/70 bg-amber-500/20 py-1 font-['Chakra_Petch'] text-[9px] font-extrabold text-amber-200 active:scale-95"
                                >
                                  SLOT 2
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onPickupGroundItem(item.id)}
                                className="w-full rounded bg-cyan-400 py-1 font-['Chakra_Petch'] text-[9px] font-extrabold text-slate-950 active:scale-95"
                              >
                                PICK UP
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Column 2: Consumables & Tactical Gear */}
              <div className="flex flex-col gap-1.5 rounded-md border border-slate-800 bg-[#0a1120] p-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-['Chakra_Petch'] text-[10px] font-bold tracking-wider text-emerald-300">
                    MEDICAL &amp; SUPPLIES
                  </span>
                  <span className="font-mono text-[8px] text-slate-300">
                    HP {hud.hp} • EP {hud.ep}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {[
                    {
                      key: 'medkit' as const,
                      name: 'Medkit',
                      sub: '+60 HP Full Heal',
                      count: hud.medkits,
                      canDrop: true,
                      accent: 'text-emerald-300',
                    },
                    {
                      key: 'bandage' as const,
                      name: 'Bandage Pack',
                      sub: '+18 HP Quick Patch',
                      count: hud.bandages,
                      canDrop: true,
                      accent: 'text-teal-300',
                    },
                    {
                      key: 'energy' as const,
                      name: 'Energy Drink',
                      sub: '+40 EP Passive Heal',
                      count: hud.energyDrinks,
                      canDrop: true,
                      accent: 'text-amber-300',
                    },
                    {
                      key: 'armor_kit' as const,
                      name: 'Armor Repair Kit',
                      sub: `+50 Vest (${hud.armorHp}/${hud.maxArmorHp})`,
                      count: hud.armorKits,
                      canDrop: false,
                      accent: 'text-cyan-300',
                    },
                    {
                      key: 'gloo' as const,
                      name: 'Gloo Wall Grenade',
                      sub: 'Instant Cover Shield',
                      count: hud.glooWalls,
                      canDrop: true,
                      accent: 'text-sky-300',
                    },
                  ].map((it) => (
                    <div
                      key={it.key}
                      className="flex items-center justify-between gap-1.5 rounded border border-slate-800 bg-[#0f172a] px-2 py-1.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-['Chakra_Petch'] text-[10px] font-bold ${it.accent}`}>
                            {it.name}
                          </span>
                          <span className="rounded bg-slate-800 px-1 font-mono text-[8.5px] font-bold text-white tabular-nums">
                            ×{it.count}
                          </span>
                        </div>
                        <div className="truncate text-[8px] text-slate-400">{it.sub}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={it.count <= 0}
                          onClick={() => onUseBackpackItem(it.key)}
                          className="rounded border border-emerald-400/70 bg-emerald-500/20 px-2 py-1 font-['Chakra_Petch'] text-[9px] font-extrabold text-emerald-200 disabled:opacity-35 active:scale-95"
                        >
                          USE
                        </button>
                        {it.canDrop && (
                          <button
                            type="button"
                            disabled={it.count <= 0}
                            onClick={() =>
                              onDropBackpackItem(it.key as 'medkit' | 'bandage' | 'energy' | 'gloo')
                            }
                            aria-label={`Drop ${it.name}`}
                            className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-400 hover:border-rose-400 hover:text-rose-300 disabled:opacity-30"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Drop Active Weapon Ammo */}
                  <div className="flex items-center justify-between gap-1.5 rounded border border-slate-800 bg-[#0f172a] px-2 py-1.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 font-['Chakra_Petch'] text-[10px] font-bold text-amber-200">
                        <Zap className="h-3 w-3 text-amber-400" />
                        <span>Active Ammo Reserve</span>
                      </div>
                      <div className="font-mono text-[8px] text-slate-400 tabular-nums">
                        {hud.isMeleeWeapon ? 'Melee Equipped' : `${hud.ammo} / ${hud.reserve} rounds`}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={hud.isMeleeWeapon || hud.reserve < 30}
                      onClick={() => onDropBackpackItem('ammo')}
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-['Chakra_Petch'] text-[8.5px] font-bold text-slate-300 hover:border-rose-400 hover:text-rose-300 disabled:opacity-35"
                    >
                      DROP 30
                    </button>
                  </div>
                </div>
              </div>

              {/* Column 3: Equipped Weapons (Swap & Drop onto Map) */}
              <div className="flex flex-col gap-1.5 rounded-md border border-slate-800 bg-[#0a1120] p-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-['Chakra_Petch'] text-[10px] font-bold tracking-wider text-amber-300">
                    EQUIPPED WEAPONS (3 SLOTS)
                  </span>
                  <span className="text-[8px] text-slate-400">SWAP / DROP</span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {hud.weaponSlots.map((slot) => {
                    const isActive = hud.weaponIdx === slot.idx;
                    const swapTarget = (slot.idx === 0 ? 1 : slot.idx === 1 ? 0 : 0) as 0 | 1 | 2;
                    return (
                      <div
                        key={slot.idx}
                        className={`rounded border p-2 ${
                          isActive
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-800 bg-[#0f172a]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[8px] font-bold text-amber-300">
                            SLOT {slot.idx + 1} • {slot.category}
                          </span>
                          <span className="rounded bg-slate-900 px-1 font-mono text-[7.5px] font-bold text-cyan-300">
                            {slot.rarity}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate font-['Chakra_Petch'] text-xs font-extrabold text-white">
                          {slot.name}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between font-mono text-[8.5px] text-slate-300 tabular-nums">
                          <span>DMG {slot.damage}</span>
                          <span>{slot.melee ? 'MELEE ∞' : `${slot.ammo}/${slot.reserve}`}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSwitchWeapon(slot.idx)}
                            className={`flex-1 rounded py-1 font-['Chakra_Petch'] text-[9px] font-extrabold active:scale-95 ${
                              isActive
                                ? 'bg-amber-400 text-slate-950'
                                : 'border border-slate-700 bg-slate-800 text-slate-200 hover:border-amber-400'
                            }`}
                          >
                            {isActive ? 'EQUIPPED' : 'HOLD'}
                          </button>
                          {slot.idx < 2 && (
                            <button
                              type="button"
                              onClick={() => onSwapWeaponSlots(slot.idx, swapTarget)}
                              title={`Swap with Slot ${swapTarget + 1}`}
                              className="flex items-center gap-0.5 rounded border border-cyan-500/50 bg-cyan-950/40 px-2 py-1 text-[8.5px] font-bold text-cyan-200 active:scale-95"
                            >
                              <ArrowLeftRight className="h-3 w-3" />
                              S{swapTarget + 1}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={slot.id === 'daranti'}
                            onClick={() => onDropWeaponSlot(slot.idx)}
                            title="Drop gun onto map"
                            className="flex items-center gap-0.5 rounded border border-rose-500/50 bg-rose-950/40 px-2 py-1 text-[8.5px] font-bold text-rose-200 disabled:opacity-30 active:scale-95"
                          >
                            <Trash2 className="h-3 w-3" />
                            DROP
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Custom HUD Editor Overlay */}
      <CustomHudEditor
        open={isCustomizingHud}
        layoutState={hudLayoutState}
        selectedControl={selectedControl}
        onChangeLayout={onChangeHudLayout}
        onResetSlot={onResetHudSlot}
        onSaveAndClose={onSaveHudEditor}
        onExitWithoutSave={onExitHudEditor}
      />
    </div>
  );
};
