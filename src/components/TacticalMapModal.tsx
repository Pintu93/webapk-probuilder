import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  MapPin,
  Navigation,
  Package,
  Trash2,
  X,
} from 'lucide-react';
import { HALF_WORLD, WORLD_SIZE } from '../game/config.ts';
import { GAME_MAPS, type GameMapId } from '../game/maps.ts';
import { getNadiCenterX } from '../game/wildlife.ts';
import type { TacticalMapSnapshot } from '../game/ThreeEngine.ts';

interface TacticalMapModalProps {
  open: boolean;
  getSnapshot: () => TacticalMapSnapshot | null;
  onSetWaypoint: (x: number, z: number) => void;
  onClearWaypoint: () => void;
  onFastTravel: (mapId: GameMapId) => void;
  onCallSupplyDrop?: () => void;
  supplyDropCooldown?: number;
  onClose: () => void;
}

const GRID_COLS = ['A', 'B', 'C'];
const GRID_ROWS = ['1', '2', '3'];

export const TacticalMapModal: React.FC<TacticalMapModalProps> = ({
  open,
  getSnapshot,
  onSetWaypoint,
  onClearWaypoint,
  onFastTravel,
  onCallSupplyDrop,
  supplyDropCooldown = 0,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [snap, setSnap] = useState<TacticalMapSnapshot | null>(null);
  const [hoveredSector, setHoveredSector] = useState<string | null>(null);

  const drawFullMap = useCallback((data: TacticalMapSnapshot) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssSize = Math.max(240, canvas.clientWidth || 512);
    const pxSize = Math.round(cssSize * dpr);
    if (canvas.width !== pxSize || canvas.height !== pxSize) {
      canvas.width = pxSize;
      canvas.height = pxSize;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const w = cssSize;
    const h = cssSize;
    const cx = w / 2;
    const cy = h / 2;
    const scale = w / WORLD_SIZE;

    // Ocean backdrop
    const oceanGrad = ctx.createRadialGradient(cx, cy, w * 0.18, cx, cy, w * 0.65);
    oceanGrad.addColorStop(0, '#0c2d4d');
    oceanGrad.addColorStop(1, '#061526');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle ocean coordinate grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    const cell = w / 3;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cell * i, 0);
      ctx.lineTo(cell * i, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, cell * i);
      ctx.lineTo(w, cell * i);
      ctx.stroke();
    }

    // Grid labels (A1..C3)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillText(`${GRID_COLS[c]}${GRID_ROWS[r]}`, c * cell + 6, r * cell + 14);
      }
    }

    // 1.28km Mega-Island landmass
    ctx.fillStyle =
      data.biome === 'ember_dusk'
        ? '#5b452a'
        : data.biome === 'night_ops'
          ? '#1e2c3a'
          : data.biome === 'monsoon_lush'
            ? '#284a2d'
            : '#335430';
    ctx.beginPath();
    ctx.arc(cx, cy, (HALF_WORLD - 28) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Jungle canopy (SE)
    ctx.fillStyle = 'rgba(21, 128, 61, 0.5)';
    ctx.beginPath();
    ctx.arc(cx + 185 * scale, cy + 165 * scale, 98 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Golden Khet farmland (SW)
    ctx.fillStyle = 'rgba(217, 119, 6, 0.42)';
    ctx.fillRect(cx + (-185 - 75) * scale, cy + (165 - 65) * scale, 150 * scale, 130 * scale);

    // Winding Nadi River
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = Math.max(4, 14 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let z = -560; z <= 560; z += 24) {
      const rx = cx + getNadiCenterX(z) * scale;
      const rz = cy + z * scale;
      if (z === -560) ctx.moveTo(rx, rz);
      else ctx.lineTo(rx, rz);
    }
    ctx.stroke();

    // Primary Highway Grid
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
    ctx.lineWidth = Math.max(2, 5 * scale);
    const gridPos = [-295, 0, 295];
    for (let i = 0; i < gridPos.length; i++) {
      const p = gridPos[i] * scale;
      ctx.beginPath();
      ctx.moveTo(cx + p, cy - 310 * scale);
      ctx.lineTo(cx + p, cy + 310 * scale);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 310 * scale, cy + p);
      ctx.lineTo(cx + 310 * scale, cy + p);
      ctx.stroke();
    }

    // Steel Railway Track Loop
    if (data.railPoints.length > 2) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i < data.railPoints.length; i++) {
        const pt = data.railPoints[i];
        const rx = cx + pt.x * scale;
        const rz = cy + pt.z * scale;
        if (i === 0) ctx.moveTo(rx, rz);
        else ctx.lineTo(rx, rz);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Safe Zone circle (BR / BLITZ)
    if (data.mode !== 'OPENWORLD') {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, data.zoneRadius * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.fill();
      ctx.restore();
    }

    // Loot chests
    for (let i = 0; i < data.lootChests.length; i++) {
      const ch = data.lootChests[i];
      ctx.fillStyle =
        ch.tier === 'legendary'
          ? '#f59e0b'
          : ch.tier === 'epic'
            ? '#c084fc'
            : ch.tier === 'rare'
              ? '#38bdf8'
              : '#4ade80';
      const lx = cx + ch.x * scale;
      const ly = cy + ch.z * scale;
      ctx.fillRect(lx - 2, ly - 2, 4, 4);
    }

    // Vehicles (cyan triangles/squares)
    ctx.fillStyle = '#22d3ee';
    for (let i = 0; i < data.vehicles.length; i++) {
      const v = data.vehicles[i];
      const vx = cx + v.x * scale;
      const vy = cy + v.z * scale;
      ctx.fillRect(vx - 2.5, vy - 2.5, 5, 5);
    }

    // Supply crates (gold diamonds)
    for (let i = 0; i < data.crates.length; i++) {
      const c = data.crates[i];
      const sx = cx + c.x * scale;
      const sy = cy + c.z * scale;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = c.falling ? '#fde047' : '#f59e0b';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-4, -4, 8, 8);
      ctx.restore();
    }

    // Nearby hostile bots (red dots)
    ctx.fillStyle = '#ef4444';
    for (let i = 0; i < data.bots.length; i++) {
      const b = data.bots[i];
      ctx.beginPath();
      ctx.arc(cx + b.x * scale, cy + b.z * scale, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9 Named District Labels
    ctx.textAlign = 'center';
    for (let i = 0; i < GAME_MAPS.length; i++) {
      const dm = GAME_MAPS[i];
      const dx = cx + dm.centerX * scale;
      const dy = cy + dm.centerZ * scale;
      const isActive = data.activeMapId === dm.id;

      ctx.fillStyle = isActive ? '#facc15' : 'rgba(251, 191, 36, 0.85)';
      ctx.beginPath();
      ctx.arc(dx, dy, isActive ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = isActive
        ? '700 10px "Chakra Petch", sans-serif'
        : '600 9px "Chakra Petch", sans-serif';
      const labelY = dy - 8;
      ctx.fillStyle = 'rgba(6, 10, 20, 0.82)';
      const tw = ctx.measureText(dm.name).width;
      ctx.fillRect(dx - tw / 2 - 4, labelY - 9, tw + 8, 12);
      ctx.fillStyle = isActive ? '#fde047' : '#e2e8f0';
      ctx.fillText(dm.name, dx, labelY);
    }

    const px = Math.max(8, Math.min(w - 8, cx + data.playerX * scale));
    const py = Math.max(8, Math.min(h - 8, cy + data.playerZ * scale));

    // Active custom Waypoint pin & dashed route line
    if (data.waypoint) {
      const wx = Math.max(8, Math.min(w - 8, cx + data.waypoint.x * scale));
      const wy = Math.max(8, Math.min(h - 8, cy + data.waypoint.z * scale));
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.restore();

      // Waypoint target ring + pin
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(wx, wy, 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(wx, wy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const distM = Math.round(Math.hypot(data.waypoint.x - data.playerX, data.waypoint.z - data.playerZ));
      const badge = `${distM}m`;
      ctx.font = '700 10px ui-monospace, SFMono-Regular, monospace';
      const bw = ctx.measureText(badge).width;
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(wx - bw / 2 - 5, wy + 10, bw + 10, 14);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText(badge, wx, wy + 20);
    }

    // Player FOV cone + directional chevron
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-data.playerYaw);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 28, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }, []);

  useEffect(() => {
    if (!open) return;
    const refresh = () => {
      const next = getSnapshot();
      if (next) {
        setSnap(next);
        drawFullMap(next);
      }
    };
    refresh();
    const id = window.setInterval(refresh, 130);
    const onResize = () => refresh();
    window.addEventListener('resize', onResize);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('resize', onResize);
    };
  }, [open, getSnapshot, drawFullMap]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const clientToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / Math.max(1, rect.width);
    const ny = (clientY - rect.top) / Math.max(1, rect.height);
    const wx = (nx - 0.5) * WORLD_SIZE;
    const wz = (ny - 0.5) * WORLD_SIZE;
    return { wx, wz };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = clientToWorld(e.clientX, e.clientY);
    if (!pos) return;
    onSetWaypoint(pos.wx, pos.wz);
    const next = getSnapshot();
    if (next) {
      setSnap(next);
      drawFullMap(next);
    }
  };

  const handleCanvasContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    onClearWaypoint();
    const next = getSnapshot();
    if (next) {
      setSnap(next);
      drawFullMap(next);
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = clientToWorld(e.clientX, e.clientY);
    if (!pos) return;
    let nearestName: string | null = null;
    let bestD = 120;
    for (let i = 0; i < GAME_MAPS.length; i++) {
      const dm = GAME_MAPS[i];
      const d = Math.hypot(dm.centerX - pos.wx, dm.centerZ - pos.wz);
      if (d < bestD) {
        bestD = d;
        nearestName = dm.name;
      }
    }
    setHoveredSector(nearestName);
  };

  const playerX = snap?.playerX ?? 0;
  const playerZ = snap?.playerZ ?? 0;
  const waypointDist = snap?.waypoint
    ? Math.round(Math.hypot(snap.waypoint.x - playerX, snap.waypoint.z - playerZ))
    : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070f]/88 p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tactical Island Map"
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-slate-700/80 bg-[#080d18] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Command Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-[#0b1222] px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Compass className="h-4 w-4 shrink-0 text-amber-400" />
            <div className="min-w-0">
              <h2 className="truncate font-['Chakra_Petch'] text-sm font-bold tracking-wider text-slate-100 sm:text-base">
                TACTICAL MEGA-ISLAND MAP
              </h2>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-400 tabular-nums">
                <span className="text-amber-300">{snap?.sector ?? 'CLOCK TOWER'}</span>
                <span>·</span>
                <span>{snap?.mode ?? 'BR'}</span>
                {snap && snap.mode !== 'OPENWORLD' && (
                  <>
                    <span>·</span>
                    <span className="text-sky-300">Zone {Math.round(snap.zoneRadius)}m</span>
                  </>
                )}
                {hoveredSector && (
                  <>
                    <span className="hidden sm:inline">·</span>
                    <span className="hidden text-slate-300 sm:inline">{hoveredSector}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onCallSupplyDrop && (
              <button
                type="button"
                onClick={onCallSupplyDrop}
                disabled={supplyDropCooldown > 0}
                className="flex items-center gap-1.5 whitespace-nowrap rounded border border-amber-500/50 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-45"
              >
                <Package className="h-3.5 w-3.5" />
                {supplyDropCooldown > 0 ? `Flare ${supplyDropCooldown}s` : 'Call Airdrop'}
              </button>
            )}
            {snap?.waypoint && (
              <button
                type="button"
                onClick={() => {
                  onClearWaypoint();
                  const next = getSnapshot();
                  if (next) {
                    setSnap(next);
                    drawFullMap(next);
                  }
                }}
                className="flex items-center gap-1 whitespace-nowrap rounded border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-900/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Pin
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Tactical Map"
              className="flex h-8 w-8 items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-amber-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Split Body: Interactive Map Canvas + District Fast Travel & Legend */}
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 md:flex-row md:overflow-hidden">
          {/* Interactive High-DPI Map Canvas */}
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
            <div className="relative aspect-square w-full max-w-[min(68dvh,540px)] overflow-hidden rounded-md border border-slate-700/80 bg-[#061526] shadow-inner">
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                onContextMenu={handleCanvasContextMenu}
                onMouseMove={handleCanvasMove}
                onMouseLeave={() => setHoveredSector(null)}
                className="block h-full w-full cursor-crosshair"
              />
            </div>

            {/* Clean Legend & Hint Strip */}
            <div className="flex w-full max-w-[540px] flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-amber-300" />
                  You
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
                  Pin{waypointDist !== null ? ` (${waypointDist}m)` : ''}
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 bg-cyan-400" />
                  Vehicle
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rotate-45 bg-amber-500" />
                  Airdrop
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-rose-500" />
                  Hostile
                </span>
              </div>
              <span className="text-slate-500">Click map to pin 3D beacon · Right-click to clear · M / Esc close</span>
            </div>
          </div>

          {/* Right District Navigation & Fast Travel Directory */}
          <div className="flex w-full shrink-0 flex-col gap-2 border-t border-slate-800 pt-2.5 md:w-72 md:border-l md:border-t-0 md:pl-3 md:pt-0">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                9 Districts · Fast Travel
              </span>
              <span className="font-mono text-[10px] text-slate-500 tabular-nums">1.28 km²</span>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-y-auto md:pr-0.5">
              {GAME_MAPS.map((dm) => {
                const dist = Math.round(Math.hypot(dm.centerX - playerX, dm.centerZ - playerZ));
                const isCurrent = snap?.activeMapId === dm.id;
                return (
                  <div
                    key={dm.id}
                    className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 transition-colors ${
                      isCurrent
                        ? 'border-amber-400/60 bg-amber-500/10'
                        : 'border-slate-800 bg-[#0c1324] hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-['Chakra_Petch'] text-xs font-bold text-slate-100">
                          {dm.name}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400 tabular-nums">
                        <span className="truncate">{dm.subtitle}</span>
                        <span>·</span>
                        <span className="text-slate-300">{dist}m</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSetWaypoint(dm.centerX, dm.centerZ);
                          const next = getSnapshot();
                          if (next) {
                            setSnap(next);
                            drawFullMap(next);
                          }
                        }}
                        title={`Pin ${dm.name}`}
                        aria-label={`Pin ${dm.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-700 bg-slate-900 text-emerald-300 transition-colors hover:border-emerald-400"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onFastTravel(dm.id);
                          onClose();
                        }}
                        title={`Fast travel to ${dm.name}`}
                        className="flex h-7 items-center gap-1 whitespace-nowrap rounded border border-amber-500/45 bg-amber-500/15 px-2 text-[10px] font-semibold text-amber-200 transition-colors hover:bg-amber-500/30"
                      >
                        <Navigation className="h-3 w-3" />
                        Go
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
  );
};
