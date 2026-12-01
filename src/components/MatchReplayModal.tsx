import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Car,
  Compass,
  Crosshair,
  Film,
  Flame,
  History,
  MapPin,
  Package,
  Pause,
  Play,
  RotateCcw,
  Skull,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { WORLD_SIZE } from '../game/config.ts';
import { getMapDef } from '../game/maps.ts';
import type { MatchReplayEvent, MatchReplayEventKind, MatchResult } from '../game/ThreeEngine.ts';
import type { MatchRecordDoc } from '../lib/firestoreStore.ts';
import { ClanBadge } from './ClanBadge.tsx';

interface MatchReplayModalProps {
  open: boolean;
  matchResult: MatchResult | null;
  matchHistory: MatchRecordDoc[];
  callsign: string;
  clan: string;
  deathReplayId?: string | null;
  killcamLoading?: boolean;
  onLaunchKillcam?: () => void;
  onClose: () => void;
}

type ReplayTab = 'current' | 'history';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getEventVisual(kind: MatchReplayEventKind): {
  icon: React.ReactNode;
  badgeClass: string;
  dotColor: string;
  label: string;
} {
  switch (kind) {
    case 'headshot':
      return {
        icon: <Target className="h-3.5 w-3.5" />,
        badgeClass: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
        dotColor: '#fb7185',
        label: 'HEADSHOT',
      };
    case 'streak':
      return {
        icon: <Flame className="h-3.5 w-3.5" />,
        badgeClass: 'border-amber-400/60 bg-amber-500/20 text-amber-300',
        dotColor: '#fbbf24',
        label: 'STREAK',
      };
    case 'kill':
      return {
        icon: <Crosshair className="h-3.5 w-3.5" />,
        badgeClass: 'border-orange-500/50 bg-orange-500/15 text-orange-300',
        dotColor: '#fb923c',
        label: 'ELIM',
      };
    case 'loot':
      return {
        icon: <Package className="h-3.5 w-3.5" />,
        badgeClass: 'border-violet-500/50 bg-violet-500/15 text-violet-300',
        dotColor: '#a78bfa',
        label: 'LOOT',
      };
    case 'vehicle':
      return {
        icon: <Car className="h-3.5 w-3.5" />,
        badgeClass: 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300',
        dotColor: '#22d3ee',
        label: 'VEHICLE',
      };
    case 'sector':
      return {
        icon: <Compass className="h-3.5 w-3.5" />,
        badgeClass: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
        dotColor: '#38bdf8',
        label: 'ROTATION',
      };
    case 'outcome':
      return {
        icon: <Trophy className="h-3.5 w-3.5" />,
        badgeClass: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
        dotColor: '#34d399',
        label: 'FINAL',
      };
    case 'drop':
    default:
      return {
        icon: <MapPin className="h-3.5 w-3.5" />,
        badgeClass: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
        dotColor: '#f59e0b',
        label: 'DROP',
      };
  }
}

function buildSynthesizedEventsFromRecord(rec: MatchRecordDoc): MatchReplayEvent[] {
  const dur = Math.max(15, rec.durationSec || 60);
  const events: MatchReplayEvent[] = [
    {
      timeSec: 0,
      kind: 'drop',
      title: `DEPLOYED: ${rec.mapName || rec.mapId}`,
      detail: `${rec.mode} deployment into ${rec.mapName || rec.mapId}`,
      sector: rec.mapName || rec.mapId,
      x: -180,
      z: -140,
    },
  ];

  const kills = Math.max(0, rec.kills || 0);
  const shownKills = Math.min(kills, 6);
  const avgDmgPerKill = kills > 0 ? Math.round((rec.damageDealt || kills * 120) / kills) : 0;

  for (let i = 0; i < shownKills; i++) {
    const frac = (i + 1) / (shownKills + 1.5);
    const t = Math.max(5, Math.round(dur * frac));
    const isStreak = i >= 2 && (i + 1) % 3 === 0;
    events.push({
      timeSec: t,
      kind: isStreak ? 'streak' : i % 2 === 1 ? 'headshot' : 'kill',
      title: isStreak
        ? `KILLSTREAK MILESTONE (${i + 1} KILLS)`
        : i % 2 === 1
          ? `PRECISION ELIMINATION #${i + 1}`
          : `HOSTILE ELIMINATED #${i + 1}`,
      detail: `~${avgDmgPerKill} avg damage dealt during ${rec.mode} skirmish`,
      sector: rec.mapName || rec.mapId,
      x: Math.round(-140 + (i + 1) * 52),
      z: Math.round(-90 + ((i % 2 === 0 ? 1 : -1) * 65)),
    });
  }

  if (kills > shownKills) {
    events.push({
      timeSec: Math.max(10, Math.round(dur * 0.82)),
      kind: 'streak',
      title: `DOMINATION SURGE (+${kills - shownKills} MORE KILLS)`,
      detail: `Sustained combat output totaling ${rec.damageDealt} damage`,
      sector: rec.mapName || rec.mapId,
      x: 110,
      z: 95,
    });
  }

  events.push({
    timeSec: dur,
    kind: 'outcome',
    title: rec.victory ? 'BOOYAH VICTORY' : 'OPERATOR ELIMINATED',
    detail: `${kills} kills • ${rec.damageDealt} damage • +${rec.xpEarned} XP in ${formatClock(dur)}`,
    sector: rec.mapName || rec.mapId,
    x: 145,
    z: 120,
  });

  return events;
}

export const MatchReplayModal: React.FC<MatchReplayModalProps> = ({
  open,
  matchResult,
  matchHistory,
  callsign,
  clan,
  deathReplayId,
  killcamLoading = false,
  onLaunchKillcam,
  onClose,
}) => {
  const [tab, setTab] = useState<ReplayTab>(matchResult ? 'current' : 'history');
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (open) {
      setTab(matchResult ? 'current' : 'history');
      setActiveIdx(0);
      setPlaying(true);
      if (matchHistory.length > 0) {
        setSelectedHistoryId(matchHistory[0].id);
      }
    }
  }, [open, matchResult, matchHistory]);

  const activeHistoryRecord = useMemo(() => {
    if (matchHistory.length === 0) return null;
    return matchHistory.find((m) => m.id === selectedHistoryId) || matchHistory[0];
  }, [matchHistory, selectedHistoryId]);

  const activeEvents = useMemo<MatchReplayEvent[]>(() => {
    if (tab === 'current' && matchResult) {
      if (matchResult.events && matchResult.events.length > 0) {
        return matchResult.events;
      }
      return buildSynthesizedEventsFromRecord({
        id: 'current',
        uid: 'local',
        mapId: matchResult.mapId,
        mapName: getMapDef(matchResult.mapId).name,
        mode: matchResult.mode,
        kills: matchResult.kills,
        deaths: matchResult.victory ? 0 : 1,
        victory: matchResult.victory,
        damageDealt: matchResult.damageDealt,
        durationSec: matchResult.durationSec,
        xpEarned: matchResult.xpEarned,
      });
    }
    if (activeHistoryRecord) {
      return buildSynthesizedEventsFromRecord(activeHistoryRecord);
    }
    return [];
  }, [tab, matchResult, activeHistoryRecord]);

  useEffect(() => {
    setActiveIdx(0);
  }, [tab, selectedHistoryId]);

  useEffect(() => {
    if (!open || !playing || activeEvents.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((curr) => {
        if (curr >= activeEvents.length - 1) {
          setPlaying(false);
          return curr;
        }
        return curr + 1;
      });
    }, 1500);
    return () => window.clearInterval(id);
  }, [open, playing, activeEvents.length]);

  const careerBenchmarks = useMemo(() => {
    const total = matchHistory.length;
    if (total === 0) {
      return { total: 0, avgKills: 0, avgDamage: 0, winRate: 0 };
    }
    const sumKills = matchHistory.reduce((acc, m) => acc + (m.kills || 0), 0);
    const sumDmg = matchHistory.reduce((acc, m) => acc + (m.damageDealt || 0), 0);
    const wins = matchHistory.reduce((acc, m) => acc + (m.victory ? 1 : 0), 0);
    return {
      total,
      avgKills: Number((sumKills / total).toFixed(1)),
      avgDamage: Math.round(sumDmg / total),
      winRate: Math.round((wins / total) * 100),
    };
  }, [matchHistory]);

  if (!open) return null;

  const currentSummary =
    tab === 'current' && matchResult
      ? {
          victory: matchResult.victory,
          mode: matchResult.mode,
          mapName: getMapDef(matchResult.mapId).name,
          sector: matchResult.sector,
          kills: matchResult.kills,
          damageDealt: matchResult.damageDealt,
          durationSec: matchResult.durationSec,
          xpEarned: matchResult.xpEarned,
        }
      : activeHistoryRecord
        ? {
            victory: activeHistoryRecord.victory,
            mode: activeHistoryRecord.mode,
            mapName: activeHistoryRecord.mapName || activeHistoryRecord.mapId,
            sector: activeHistoryRecord.mapName || activeHistoryRecord.mapId,
            kills: activeHistoryRecord.kills,
            damageDealt: activeHistoryRecord.damageDealt,
            durationSec: activeHistoryRecord.durationSec,
            xpEarned: activeHistoryRecord.xpEarned,
          }
        : null;

  const clampedIdx = Math.min(activeIdx, Math.max(0, activeEvents.length - 1));
  const highlightedEvent = activeEvents[clampedIdx] || null;

  const toMapPct = (coord: number) => {
    const norm = (coord + WORLD_SIZE * 0.5) / WORLD_SIZE;
    return Math.max(6, Math.min(94, norm * 100));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/90 p-2 sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-amber-500/45 bg-[#0b1120] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#080d18] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-300">
              <Film className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-['Chakra_Petch'] text-sm font-bold tracking-widest text-amber-300 sm:text-base">
                  TACTICAL MATCH REPLAY
                </h2>
                <ClanBadge clan={clan} compact />
              </div>
              <p className="text-[10px] text-slate-400">
                OPERATOR: <span className="font-semibold text-slate-200">{callsign}</span> • KEY ENCOUNTERS &amp; MATCH RECORD ANALYSIS
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {matchResult && (
              <button
                type="button"
                onClick={() => setTab('current')}
                className={`rounded-md border px-2.5 py-1 text-[10px] font-bold tracking-wider transition ${
                  tab === 'current'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                THIS MATCH ({matchResult.events?.length || 0})
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[10px] font-bold tracking-wider transition ${
                tab === 'history'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <History className="h-3 w-3" />
              HISTORY ({matchHistory.length})
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close replay"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {tab === 'history' && matchHistory.length > 0 && (
            <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
              {matchHistory.slice(0, 12).map((rec) => {
                const selected = activeHistoryRecord?.id === rec.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedHistoryId(rec.id)}
                    className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-left transition ${
                      selected
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-slate-800 bg-[#0f172a] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-bold">
                      <span className={rec.victory ? 'text-emerald-400' : 'text-rose-400'}>
                        {rec.victory ? 'BOOYAH' : 'DEFEAT'}
                      </span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-200">{rec.mapName || rec.mapId}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[9px] text-slate-400">
                      {rec.kills}K • {rec.damageDealt} DMG • {formatClock(rec.durationSec)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!currentSummary ? (
            <div className="rounded-xl border border-slate-800 bg-[#080d18] p-8 text-center">
              <Film className="mx-auto h-8 w-8 text-slate-600" />
              <div className="mt-2 font-['Chakra_Petch'] text-sm font-bold text-slate-300">
                NO MATCH RECORD AVAILABLE YET
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Complete a Battle Royale or Blitz match to inspect your encounter replay and combat benchmarks.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              {/* Left Column: Tactical Encounter Map + Scrubber + Career Benchmark */}
              <div className="flex flex-col gap-3 md:col-span-5">
                {/* Summary Verdict Card */}
                <div className="rounded-lg border border-slate-800 bg-[#080d18] p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {currentSummary.victory ? (
                        <Trophy className="h-4 w-4 text-amber-400" />
                      ) : (
                        <Skull className="h-4 w-4 text-rose-400" />
                      )}
                      <span
                        className={`font-['Chakra_Petch'] text-sm font-bold tracking-wider ${
                          currentSummary.victory ? 'text-amber-300' : 'text-rose-400'
                        }`}
                      >
                        {currentSummary.victory ? 'BOOYAH VICTORY' : 'ELIMINATED'}
                      </span>
                    </div>
                    <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                      {currentSummary.mode} • {formatClock(currentSummary.durationSec)}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-xs">
                    <div className="rounded border border-slate-800/80 bg-[#0f172a] p-2 text-center">
                      <div className="text-[9px] text-slate-400">KILLS</div>
                      <div className="text-base font-bold text-rose-400 tabular-nums">{currentSummary.kills}</div>
                    </div>
                    <div className="rounded border border-slate-800/80 bg-[#0f172a] p-2 text-center">
                      <div className="text-[9px] text-slate-400">DAMAGE</div>
                      <div className="text-base font-bold text-emerald-400 tabular-nums">
                        {currentSummary.damageDealt}
                      </div>
                    </div>
                    <div className="rounded border border-slate-800/80 bg-[#0f172a] p-2 text-center">
                      <div className="text-[9px] text-slate-400">XP GAIN</div>
                      <div className="text-base font-bold text-amber-300 tabular-nums">
                        +{currentSummary.xpEarned}
                      </div>
                    </div>
                  </div>
                  {tab === 'current' &&
                    matchResult &&
                    !matchResult.victory &&
                    deathReplayId &&
                    onLaunchKillcam && (
                      <button
                        type="button"
                        disabled={killcamLoading}
                        onClick={() => {
                          onClose();
                          onLaunchKillcam();
                        }}
                        className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/60 bg-rose-500/15 px-3 py-2 text-[11px] font-bold tracking-wider text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-60"
                      >
                        <Crosshair className="h-3.5 w-3.5" />
                        {killcamLoading
                          ? 'LOADING SERVER KILLCAM...'
                          : `WATCH 10s ATTACKER POV (${matchResult.deathReplay?.attackerName || 'KILLER'})`}
                      </button>
                    )}
                </div>

                {/* 2D Tactical Encounter Radar Plot */}
                <div className="rounded-lg border border-slate-800 bg-[#080d18] p-3">
                  <div className="mb-2 flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-400">
                    <span>ENCOUNTER RADAR • {currentSummary.mapName}</span>
                    <span className="font-mono text-amber-300">
                      {clampedIdx + 1}/{Math.max(1, activeEvents.length)}
                    </span>
                  </div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md border border-slate-700/80 bg-[#0d1628]">
                    {/* Radar Grid */}
                    <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <line x1="25" y1="0" x2="25" y2="100" stroke="#1e293b" strokeWidth="0.4" />
                      <line x1="50" y1="0" x2="50" y2="100" stroke="#1e293b" strokeWidth="0.4" />
                      <line x1="75" y1="0" x2="75" y2="100" stroke="#1e293b" strokeWidth="0.4" />
                      <line x1="0" y1="25" x2="100" y2="25" stroke="#1e293b" strokeWidth="0.4" />
                      <line x1="0" y1="50" x2="100" y2="50" stroke="#1e293b" strokeWidth="0.4" />
                      <line x1="0" y1="75" x2="100" y2="75" stroke="#1e293b" strokeWidth="0.4" />
                      <circle cx="50" cy="50" r="38" fill="none" stroke="#334155" strokeWidth="0.5" strokeDasharray="2 2" />

                      {/* Trajectory Path up to activeIdx */}
                      {activeEvents.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="1.2"
                          strokeOpacity="0.7"
                          points={activeEvents
                            .slice(0, clampedIdx + 1)
                            .map((ev) => `${toMapPct(ev.x)},${toMapPct(ev.z)}`)
                            .join(' ')}
                        />
                      )}

                      {/* Event Markers */}
                      {activeEvents.map((ev, idx) => {
                        const cx = toMapPct(ev.x);
                        const cy = toMapPct(ev.z);
                        const vis = getEventVisual(ev.kind);
                        const isCurrent = idx === clampedIdx;
                        const isPast = idx <= clampedIdx;
                        return (
                          <g key={`${ev.timeSec}-${idx}`}>
                            {isCurrent && (
                              <circle
                                cx={cx}
                                cy={cy}
                                r="5.2"
                                fill="none"
                                stroke={vis.dotColor}
                                strokeWidth="1"
                                strokeOpacity="0.85"
                              />
                            )}
                            <circle
                              cx={cx}
                              cy={cy}
                              r={isCurrent ? '2.8' : '1.7'}
                              fill={vis.dotColor}
                              fillOpacity={isPast ? 1 : 0.35}
                            />
                          </g>
                        );
                      })}
                    </svg>

                    {highlightedEvent && (
                      <div className="absolute bottom-1.5 left-1.5 right-1.5 rounded border border-amber-500/35 bg-[#070b14]/90 px-2 py-1 text-[10px]">
                        <div className="flex items-center justify-between gap-2 font-bold text-amber-300">
                          <span className="truncate">{highlightedEvent.title}</span>
                          <span className="shrink-0 font-mono text-slate-400">
                            {formatClock(highlightedEvent.timeSec)}
                          </span>
                        </div>
                        <div className="truncate text-[9px] text-slate-300">{highlightedEvent.detail}</div>
                      </div>
                    )}
                  </div>

                  {/* Playback Controls */}
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (clampedIdx >= activeEvents.length - 1) {
                          setActiveIdx(0);
                          setPlaying(true);
                        } else {
                          setPlaying((p) => !p);
                        }
                      }}
                      className="flex items-center gap-1 rounded-md bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-slate-950"
                    >
                      {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-slate-950" />}
                      {playing ? 'PAUSE' : 'PLAY'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveIdx(0);
                        setPlaying(true);
                      }}
                      className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-300 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      RESTART
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, activeEvents.length - 1)}
                      value={clampedIdx}
                      onChange={(e) => {
                        setPlaying(false);
                        setActiveIdx(Number(e.target.value));
                      }}
                      className="h-1.5 flex-1 accent-amber-400"
                    />
                  </div>
                </div>

                {/* Career History Benchmark */}
                <div className="rounded-lg border border-slate-800 bg-[#080d18] p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-cyan-300">
                    <Award className="h-3.5 w-3.5" />
                    CAREER MATCH HISTORY BENCHMARK ({careerBenchmarks.total} RECORDS)
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                    <div className="rounded border border-slate-800 bg-[#0f172a] p-1.5 text-center">
                      <div className="text-[9px] text-slate-400">AVG KILLS</div>
                      <div className="font-bold text-slate-100">{careerBenchmarks.avgKills}</div>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#0f172a] p-1.5 text-center">
                      <div className="text-[9px] text-slate-400">AVG DMG</div>
                      <div className="font-bold text-slate-100">{careerBenchmarks.avgDamage}</div>
                    </div>
                    <div className="rounded border border-slate-800 bg-[#0f172a] p-1.5 text-center">
                      <div className="text-[9px] text-slate-400">WIN RATE</div>
                      <div className="font-bold text-emerald-400">{careerBenchmarks.winRate}%</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Key Events & Encounter Timeline */}
              <div className="flex flex-col rounded-lg border border-slate-800 bg-[#080d18] p-3 md:col-span-7">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider text-amber-300">
                    KEY EVENTS &amp; ENCOUNTER TIMELINE ({activeEvents.length})
                  </span>
                  <span className="text-[9px] text-slate-400">CLICK ANY EVENT TO JUMP</span>
                </div>
                <div className="flex max-h-[380px] flex-col gap-1.5 overflow-y-auto pr-1">
                  {activeEvents.map((ev, idx) => {
                    const vis = getEventVisual(ev.kind);
                    const isCurrent = idx === clampedIdx;
                    return (
                      <button
                        key={`${ev.timeSec}-${ev.title}-${idx}`}
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setActiveIdx(idx);
                        }}
                        className={`flex items-start gap-2.5 rounded-lg border p-2 text-left transition ${
                          isCurrent
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-800/90 bg-[#0e1526] hover:border-slate-600'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0 font-mono text-[10px] font-bold text-slate-400 tabular-nums">
                          {formatClock(ev.timeSec)}
                        </div>
                        <div
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${vis.badgeClass}`}
                        >
                          {vis.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-['Chakra_Petch'] text-xs font-bold text-slate-100">
                              {ev.title}
                            </span>
                            <span
                              className={`shrink-0 rounded border px-1.5 py-0.5 text-[8px] font-bold tracking-wider ${vis.badgeClass}`}
                            >
                              {vis.label}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-400">{ev.detail}</div>
                          <div className="mt-0.5 text-[9px] text-slate-500">SECTOR: {ev.sector}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
