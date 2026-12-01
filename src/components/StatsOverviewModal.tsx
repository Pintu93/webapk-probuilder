import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Clock, Crosshair, Flame, LogIn, MapPin, Shield, Skull, TrendingUp, Trophy, X } from 'lucide-react';
import type { MatchRecordDoc, StoredGameMode } from '../lib/firestoreStore.ts';

interface StatsOverviewModalProps {
  open: boolean;
  matchHistory: MatchRecordDoc[];
  callsign: string;
  clan?: string;
  level?: number;
  isSignedIn?: boolean;
  loading?: boolean;
  onSignIn?: () => void;
  onClose: () => void;
}

type ModeFilter = 'ALL' | StoredGameMode;

function formatCombatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function formatModeLabel(mode: StoredGameMode): string {
  if (mode === 'BR') return 'Battle Royale';
  if (mode === 'BLITZ') return 'Blitz Arena';
  return 'Open World';
}

export const StatsOverviewModal: React.FC<StatsOverviewModalProps> = ({
  open,
  matchHistory,
  callsign,
  clan,
  level,
  isSignedIn = false,
  loading = false,
  onSignIn,
  onClose,
}) => {
  const [modeFilter, setModeFilter] = useState<ModeFilter>('ALL');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredMatches = useMemo(() => {
    if (modeFilter === 'ALL') return matchHistory;
    return matchHistory.filter((m) => m.mode === modeFilter);
  }, [matchHistory, modeFilter]);

  const stats = useMemo(() => {
    const totalMatches = filteredMatches.length;
    if (totalMatches === 0) {
      return {
        totalMatches: 0,
        totalWins: 0,
        totalLosses: 0,
        totalKills: 0,
        totalDeaths: 0,
        kdRatio: 0,
        kdDisplay: '0.00',
        winRate: 0,
        avgKills: '0.0',
        bestKills: 0,
        totalDamage: 0,
        avgDamage: 0,
        totalDurationSec: 0,
        totalXp: 0,
        topMapName: 'None',
        topMapMatches: 0,
        topMapWins: 0,
        killSharePct: 0,
        kdTrendData: [] as Array<{
          label: string;
          kd: number;
          kills: number;
          deaths: number;
          mapName: string;
          mode: string;
          outcome: string;
        }>,
        peakKd: '0.00',
      };
    }

    let totalWins = 0;
    let totalKills = 0;
    let totalDeaths = 0;
    let bestKills = 0;
    let totalDamage = 0;
    let totalDurationSec = 0;
    let totalXp = 0;
    const mapTally = new Map<string, { name: string; matches: number; wins: number }>();

    for (const rec of filteredMatches) {
      const kills = Math.max(0, Number(rec.kills) || 0);
      const deaths = Math.max(0, Number(rec.deaths) || 0);
      const damage = Math.max(0, Number(rec.damageDealt) || 0);
      const duration = Math.max(0, Number(rec.durationSec) || 0);
      const xp = Math.max(0, Number(rec.xpEarned) || 0);

      if (rec.victory) totalWins += 1;
      totalKills += kills;
      totalDeaths += deaths;
      if (kills > bestKills) bestKills = kills;
      totalDamage += damage;
      totalDurationSec += duration;
      totalXp += xp;

      const mapName = rec.mapName || 'Unknown District';
      const current = mapTally.get(mapName) || { name: mapName, matches: 0, wins: 0 };
      current.matches += 1;
      if (rec.victory) current.wins += 1;
      mapTally.set(mapName, current);
    }

    const totalLosses = Math.max(0, totalMatches - totalWins);
    const kdRatio = totalDeaths > 0 ? totalKills / totalDeaths : totalKills;
    const winRate = Math.round((totalWins / totalMatches) * 100);
    const avgKills = (totalKills / totalMatches).toFixed(1);
    const avgDamage = Math.round(totalDamage / totalMatches);
    const sortedMaps = Array.from(mapTally.values()).sort((a, b) => b.matches - a.matches);
    const topMap = sortedMaps[0];
    const totalEncounters = totalKills + totalDeaths;
    const killSharePct = totalEncounters > 0 ? Math.round((totalKills / totalEncounters) * 100) : 0;

    // Chronological trend over the last 10 matches (oldest -> newest)
    const lastTenChronological = [...filteredMatches].slice(0, 10).reverse();
    let peakKd = 0;
    const kdTrendData = lastTenChronological.map((rec, idx) => {
      const kills = Math.max(0, Number(rec.kills) || 0);
      const deaths = Math.max(0, Number(rec.deaths) || 0);
      const kdVal = Number((deaths > 0 ? kills / deaths : kills).toFixed(2));
      if (kdVal > peakKd) peakKd = kdVal;
      return {
        label: `M${idx + 1}`,
        kd: kdVal,
        kills,
        deaths,
        mapName: rec.mapName || 'Unknown District',
        mode: formatModeLabel(rec.mode),
        outcome: rec.victory ? 'Victory' : 'Eliminated',
      };
    });

    return {
      totalMatches,
      totalWins,
      totalLosses,
      totalKills,
      totalDeaths,
      kdRatio,
      kdDisplay: kdRatio.toFixed(2),
      winRate,
      avgKills,
      bestKills,
      totalDamage,
      avgDamage,
      totalDurationSec,
      totalXp,
      topMapName: topMap?.name || 'None',
      topMapMatches: topMap?.matches || 0,
      topMapWins: topMap?.wins || 0,
      killSharePct,
      kdTrendData,
      peakKd: peakKd.toFixed(2),
    };
  }, [filteredMatches]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-overview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070f]/82 p-3 sm:p-6"
    >
      <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#090f1d] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="stats-overview-title"
              className="font-['Chakra_Petch'] text-xl font-bold tracking-tight text-white sm:text-2xl"
            >
              Combat Performance Overview
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-medium text-slate-200">{callsign}</span>
              {clan && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{clan}</span>
                </>
              )}
              {typeof level === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Level {level}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{matchHistory.length} Recorded Matches</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode Filter Segmented Control */}
            <div
              role="tablist"
              aria-label="Filter statistics by game mode"
              className="flex items-center gap-1 rounded-lg bg-[#050912] p-1 border border-slate-800/80"
            >
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'BR', label: 'BR' },
                  { id: 'BLITZ', label: 'Blitz' },
                  { id: 'OPENWORLD', label: 'Open' },
                ] as const
              ).map((tab) => {
                const active = modeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setModeFilter(tab.id)}
                    className={`min-h-[32px] whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close statistics overview"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#0d1527] text-slate-300 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {loading ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 text-center">
              <BarChart3 className="h-7 w-7 text-slate-500" />
              <p className="text-sm font-medium text-slate-300">Loading match history…</p>
            </div>
          ) : stats.totalMatches === 0 ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-800/80 bg-[#0d1424] px-6 py-10 text-center">
              <Trophy className="h-8 w-8 text-amber-400/80" />
              <div>
                <h3 className="font-['Chakra_Petch'] text-lg font-bold text-white">
                  {modeFilter === 'ALL' ? 'No Matches Recorded Yet' : `No ${formatModeLabel(modeFilter)} Matches Yet`}
                </h3>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400">
                  {modeFilter === 'ALL'
                    ? 'Complete a match in any district to populate your total wins, total kills, and kill/death ratio.'
                    : 'Switch back to All modes or complete a match in this mode to view its historical performance.'}
                </p>
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                {modeFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setModeFilter('ALL')}
                    className="min-h-[40px] rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700"
                  >
                    Show All Modes
                  </button>
                )}
                {!isSignedIn && onSignIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Sign In to Sync History
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Primary 3-Column Visual Grid: Total Wins, Total Kills, Kill/Death Ratio */}
              <section aria-label="Core performance metrics">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {/* Card 1: Total Wins */}
                  <div className="rounded-xl border border-slate-800 bg-[#0d1527] p-5">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                      <span>Total Wins</span>
                      <Trophy className="h-4 w-4 text-amber-400" />
                    </div>
                    <div className="mt-2 font-['Chakra_Petch'] text-4xl font-bold leading-none text-white tabular-nums">
                      {stats.totalWins.toLocaleString()}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                      <span>Win Rate {stats.winRate}%</span>
                      <span>
                        {stats.totalWins}W / {stats.totalLosses}L
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${Math.min(100, stats.winRate)}%` }}
                      />
                    </div>
                  </div>

                  {/* Card 2: Total Kills */}
                  <div className="rounded-xl border border-slate-800 bg-[#0d1527] p-5">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                      <span>Total Kills</span>
                      <Crosshair className="h-4 w-4 text-cyan-400" />
                    </div>
                    <div className="mt-2 font-['Chakra_Petch'] text-4xl font-bold leading-none text-white tabular-nums">
                      {stats.totalKills.toLocaleString()}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                      <span>{stats.avgKills} avg / match</span>
                      <span>Peak {stats.bestKills}</span>
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.round((Number(stats.avgKills) / Math.max(1, stats.bestKills)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Card 3: Kill / Death Ratio */}
                  <div className="rounded-xl border border-slate-800 bg-[#0d1527] p-5">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                      <span>Kill / Death Ratio</span>
                      <Skull className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div className="mt-2 font-['Chakra_Petch'] text-4xl font-bold leading-none text-white tabular-nums">
                      {stats.kdDisplay}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                      <span>{stats.totalKills} Kills</span>
                      <span>{stats.totalDeaths} Deaths</span>
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                        style={{ width: `${Math.min(100, stats.killSharePct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* K/D Ratio Trend Line Chart (Last 10 Matches) */}
              <section aria-label="Kill to death ratio trend over recent matches" className="border-t border-slate-800/80 pt-5">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                    <h3 className="font-['Chakra_Petch'] text-sm font-bold text-slate-100">
                      K/D Ratio Trend
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                    <span>Last {stats.kdTrendData.length} {stats.kdTrendData.length === 1 ? 'match' : 'matches'}</span>
                    <span aria-hidden="true">·</span>
                    <span>Avg {stats.kdDisplay}</span>
                    <span aria-hidden="true">·</span>
                    <span>Peak {stats.peakKd}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800/80 bg-[#0b1222] p-4">
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={stats.kdTrendData} margin={{ top: 10, right: 16, left: -16, bottom: 2 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: '#94a3b8', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          dy={6}
                        />
                        <YAxis
                          tick={{ fill: '#94a3b8', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          width={40}
                          allowDecimals
                        />
                        <Tooltip
                          cursor={{ stroke: '#334155', strokeDasharray: '4 4' }}
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null;
                            const row = payload[0].payload as {
                              label: string;
                              kd: number;
                              kills: number;
                              deaths: number;
                              mapName: string;
                              mode: string;
                              outcome: string;
                            };
                            return (
                              <div className="rounded-lg border border-slate-700 bg-[#070c17] px-3 py-2 text-xs shadow-xl">
                                <div className="flex items-center justify-between gap-4 font-semibold text-white">
                                  <span>{row.label} · {row.mapName}</span>
                                  <span className={row.outcome === 'Victory' ? 'text-amber-300' : 'text-slate-400'}>
                                    {row.outcome}
                                  </span>
                                </div>
                                <div className="mt-1 flex items-center gap-2 font-mono text-emerald-300 tabular-nums">
                                  <span>K/D {row.kd.toFixed(2)}</span>
                                  <span className="text-slate-500">·</span>
                                  <span className="text-slate-300">{row.kills}K / {row.deaths}D</span>
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-400">{row.mode}</div>
                              </div>
                            );
                          }}
                        />
                        <ReferenceLine
                          y={Number(stats.kdRatio.toFixed(2))}
                          stroke="#f59e0b"
                          strokeDasharray="4 4"
                          strokeOpacity={0.7}
                        />
                        <Line
                          type="monotone"
                          dataKey="kd"
                          name="K/D Ratio"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          dot={{ r: 4, fill: '#090f1d', stroke: '#10b981', strokeWidth: 2 }}
                          activeDot={{ r: 6, fill: '#10b981', stroke: '#ecfdf5', strokeWidth: 2 }}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/60 pt-2 text-[11px] text-slate-400">
                    <span>Chronological order from oldest (M1) to most recent match</span>
                    <span className="font-mono text-amber-300/90 tabular-nums">
                      Dashed line: Career average ({stats.kdDisplay} K/D)
                    </span>
                  </div>
                </div>
              </section>

              {/* Secondary 3-Column Supporting Telemetry Grid */}
              <section aria-label="Additional historical metrics">
                <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-5 sm:grid-cols-3">
                  <div className="flex items-start justify-between rounded-lg border border-slate-800/75 bg-[#0b1222] px-4 py-3.5">
                    <div>
                      <div className="text-xs text-slate-400">Damage Output</div>
                      <div className="mt-1 font-['Chakra_Petch'] text-xl font-bold text-slate-100 tabular-nums">
                        {stats.totalDamage.toLocaleString()}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {stats.avgDamage.toLocaleString()} avg per match
                      </div>
                    </div>
                    <Flame className="h-4 w-4 shrink-0 text-orange-400" />
                  </div>

                  <div className="flex items-start justify-between rounded-lg border border-slate-800/75 bg-[#0b1222] px-4 py-3.5">
                    <div className="min-w-0 pr-2">
                      <div className="text-xs text-slate-400">Most Played District</div>
                      <div className="mt-1 truncate font-['Chakra_Petch'] text-xl font-bold text-slate-100">
                        {stats.topMapName}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {stats.topMapMatches} matches · {stats.topMapWins} wins
                      </div>
                    </div>
                    <MapPin className="h-4 w-4 shrink-0 text-sky-400" />
                  </div>

                  <div className="flex items-start justify-between rounded-lg border border-slate-800/75 bg-[#0b1222] px-4 py-3.5">
                    <div>
                      <div className="text-xs text-slate-400">Field Time & XP</div>
                      <div className="mt-1 font-['Chakra_Petch'] text-xl font-bold text-slate-100 tabular-nums">
                        {formatCombatDuration(stats.totalDurationSec)}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {stats.totalXp.toLocaleString()} total XP earned
                      </div>
                    </div>
                    <Clock className="h-4 w-4 shrink-0 text-indigo-400" />
                  </div>
                </div>
              </section>

              {/* Recent Match Ledger */}
              <section aria-label="Recent match records" className="border-t border-slate-800/80 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-['Chakra_Petch'] text-sm font-bold text-slate-200">
                    Recent Match Ledger
                  </h3>
                  <span className="text-xs text-slate-400 tabular-nums">
                    Showing latest {Math.min(10, filteredMatches.length)} of {filteredMatches.length}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-lg border border-slate-800/80 bg-[#0b1222]">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="px-4 py-2.5 font-medium">Outcome</th>
                        <th className="px-4 py-2.5 font-medium">District</th>
                        <th className="px-4 py-2.5 font-medium">Mode</th>
                        <th className="px-4 py-2.5 text-right font-medium">Kills</th>
                        <th className="px-4 py-2.5 text-right font-medium">Deaths</th>
                        <th className="px-4 py-2.5 text-right font-medium">K/D</th>
                        <th className="px-4 py-2.5 text-right font-medium">Damage</th>
                        <th className="px-4 py-2.5 text-right font-medium">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredMatches.slice(0, 10).map((rec) => {
                        const rowKd = rec.deaths > 0 ? (rec.kills / rec.deaths).toFixed(2) : rec.kills.toFixed(2);
                        return (
                          <tr key={rec.id} className="transition-colors hover:bg-slate-800/35">
                            <td className="px-4 py-2.5 font-semibold whitespace-nowrap">
                              <span
                                className={rec.victory ? 'text-amber-300' : 'text-slate-400'}
                              >
                                {rec.victory ? 'Victory' : 'Eliminated'}
                              </span>
                            </td>
                            <td className="max-w-[160px] truncate px-4 py-2.5 text-slate-200">
                              {rec.mapName}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-slate-400">
                              {formatModeLabel(rec.mode)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-semibold text-cyan-300 tabular-nums">
                              {rec.kills}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-400 tabular-nums">
                              {rec.deaths}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-300 tabular-nums">
                              {rowKd}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-300 tabular-nums">
                              {rec.damageDealt.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-400 tabular-nums">
                              {formatCombatDuration(rec.durationSec)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/90 px-5 py-3.5 text-xs text-slate-400 sm:px-6">
          <div className="flex items-center gap-2">
            <Shield className="h-3.5 w-3.5 text-slate-500" />
            <span>
              {isSignedIn ? 'Synced with Cloud Firestore match archive' : 'Stored locally in browser session'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg bg-slate-800 px-5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
