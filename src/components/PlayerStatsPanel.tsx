import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Flame, LogIn, MapPin, Skull, Swords, Trophy } from 'lucide-react';
import type { MatchRecordDoc } from '../lib/firestoreStore.ts';

interface PlayerStatsPanelProps {
  isSignedIn: boolean;
  signingIn: boolean;
  loading: boolean;
  matches: MatchRecordDoc[];
  onSignIn: () => void;
}

const MAP_BAR_COLORS = ['#f59e0b', '#06b6d4', '#10b981', '#f97316', '#a855f7', '#ec4899'];

export const PlayerStatsPanel: React.FC<PlayerStatsPanelProps> = ({
  isSignedIn,
  signingIn,
  loading,
  matches,
  onSignIn,
}) => {
  const analytics = useMemo(() => {
    if (matches.length === 0) {
      return {
        totalMatches: 0,
        totalKills: 0,
        totalDeaths: 0,
        kdRatio: '0.00',
        winRate: 0,
        avgDamage: 0,
        mostPlayedMap: 'N/A',
        mostPlayedMapCount: 0,
        kdChartData: [] as Array<{ label: string; kills: number; deaths: number; kd: number; mapName: string }>,
        mapChartData: [] as Array<{ map: string; fullMap: string; matches: number; wins: number }>,
        damageChartData: [] as Array<{ label: string; damage: number; kills: number; mapName: string }>,
      };
    }

    let totalKills = 0;
    let totalDeaths = 0;
    let totalWins = 0;
    let totalDamage = 0;
    const mapCounts = new Map<string, { fullMap: string; matches: number; wins: number }>();

    for (const m of matches) {
      totalKills += m.kills;
      totalDeaths += m.deaths;
      if (m.victory) totalWins++;
      totalDamage += m.damageDealt;

      const cur = mapCounts.get(m.mapName) || { fullMap: m.mapName, matches: 0, wins: 0 };
      cur.matches += 1;
      if (m.victory) cur.wins += 1;
      mapCounts.set(m.mapName, cur);
    }

    const sortedMaps = Array.from(mapCounts.values()).sort((a, b) => b.matches - a.matches);
    const topMap = sortedMaps[0];
    const kdNum = totalDeaths > 0 ? totalKills / totalDeaths : totalKills;
    const avgDamage = Math.round(totalDamage / matches.length);
    const winRate = Math.round((totalWins / matches.length) * 100);

    // Chronological order for recent 10 matches
    const chronological = [...matches].slice(0, 10).reverse();

    const kdChartData = chronological.map((m, i) => ({
      label: `M${i + 1}`,
      kills: m.kills,
      deaths: m.deaths,
      kd: Number((m.deaths > 0 ? m.kills / m.deaths : m.kills).toFixed(2)),
      mapName: m.mapName,
    }));

    const mapChartData = sortedMaps.slice(0, 6).map((entry) => ({
      map: entry.fullMap.length > 9 ? `${entry.fullMap.slice(0, 8)}…` : entry.fullMap,
      fullMap: entry.fullMap,
      matches: entry.matches,
      wins: entry.wins,
    }));

    const damageChartData = chronological.map((m, i) => ({
      label: `M${i + 1}`,
      damage: m.damageDealt,
      kills: m.kills,
      mapName: m.mapName,
    }));

    return {
      totalMatches: matches.length,
      totalKills,
      totalDeaths,
      kdRatio: kdNum.toFixed(2),
      winRate,
      avgDamage,
      mostPlayedMap: topMap?.fullMap || 'N/A',
      mostPlayedMapCount: topMap?.matches || 0,
      kdChartData,
      mapChartData,
      damageChartData,
    };
  }, [matches]);

  if (!isSignedIn) {
    return (
      <div className="flex flex-col items-center justify-center gap-2.5 py-5 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <div className="font-['Chakra_Petch'] text-sm font-bold tracking-wider text-slate-100">
            CLOUD PLAYER STATS
          </div>
          <p className="mt-0.5 max-w-md text-[11px] text-slate-400">
            Sign in with Google to record your match history in Firestore and track your K/D ratio, most played map,
            and average damage per match.
          </p>
        </div>
        <button
          type="button"
          disabled={signingIn}
          onClick={onSignIn}
          className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold tracking-wider text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
        >
          <LogIn className="h-3.5 w-3.5" />
          {signingIn ? 'SIGNING IN...' : 'SIGN IN WITH GOOGLE'}
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 text-xs font-semibold tracking-wider text-slate-400">
        Loading match telemetry from Firestore...
      </div>
    );
  }

  if (analytics.totalMatches === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-5 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300">
          <Trophy className="h-5 w-5" />
        </div>
        <div className="font-['Chakra_Petch'] text-sm font-bold tracking-wider text-slate-100">
          NO MATCHES RECORDED YET
        </div>
        <p className="max-w-md text-[11px] text-slate-400">
          Drop into any district and finish a match to automatically sync your kills, deaths, map preference, and
          damage stats to Firestore.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-[#0d1526] px-2.5 py-2">
          <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-slate-400">
            <span>K/D RATIO</span>
            <Swords className="h-3 w-3 text-amber-400" />
          </div>
          <div className="mt-0.5 font-['Chakra_Petch'] text-lg font-bold tabular-nums text-amber-300">
            {analytics.kdRatio}
          </div>
          <div className="font-mono text-[9px] text-slate-400 tabular-nums">
            {analytics.totalKills} K · {analytics.totalDeaths} D
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0d1526] px-2.5 py-2">
          <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-slate-400">
            <span>MOST PLAYED MAP</span>
            <MapPin className="h-3 w-3 text-cyan-400" />
          </div>
          <div className="mt-0.5 truncate font-['Chakra_Petch'] text-sm font-bold text-cyan-300 sm:text-base">
            {analytics.mostPlayedMap}
          </div>
          <div className="font-mono text-[9px] text-slate-400 tabular-nums">
            {analytics.mostPlayedMapCount} / {analytics.totalMatches} matches
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0d1526] px-2.5 py-2">
          <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-slate-400">
            <span>AVG DAMAGE</span>
            <Flame className="h-3 w-3 text-rose-400" />
          </div>
          <div className="mt-0.5 font-['Chakra_Petch'] text-lg font-bold tabular-nums text-rose-300">
            {analytics.avgDamage.toLocaleString()}
          </div>
          <div className="font-mono text-[9px] text-slate-400 tabular-nums">per match</div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0d1526] px-2.5 py-2">
          <div className="flex items-center justify-between text-[9px] font-bold tracking-wider text-slate-400">
            <span>WIN RATE</span>
            <Skull className="h-3 w-3 text-emerald-400" />
          </div>
          <div className="mt-0.5 font-['Chakra_Petch'] text-lg font-bold tabular-nums text-emerald-300">
            {analytics.winRate}%
          </div>
          <div className="font-mono text-[9px] text-slate-400 tabular-nums">
            {analytics.totalMatches} synced matches
          </div>
        </div>
      </div>

      {/* 3 Recharts Bar Charts: K/D History, Matches by Map, Damage per Match */}
      <div className="grid gap-2 md:grid-cols-3">
        {/* Chart 1: Kills vs Deaths (K/D Ratio per Match) */}
        <div className="rounded-lg border border-slate-800 bg-[#0b1324] p-2">
          <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-200">
            <span>K/D BY MATCH</span>
            <span className="font-mono text-[9px] text-amber-300 tabular-nums">K/D {analytics.kdRatio}</span>
          </div>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.kdChartData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090f1d',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '10px',
                    color: '#f1f5f9',
                  }}
                />
                <Bar dataKey="kills" name="Kills" fill="#f59e0b" radius={[3, 3, 0, 0]} maxBarSize={18} />
                <Bar dataKey="deaths" name="Deaths" fill="#f43f5e" radius={[3, 3, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Most Played Maps */}
        <div className="rounded-lg border border-slate-800 bg-[#0b1324] p-2">
          <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-200">
            <span>MATCHES BY MAP</span>
            <span className="truncate font-mono text-[9px] text-cyan-300">{analytics.mostPlayedMap}</span>
          </div>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.mapChartData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="map" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090f1d',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '10px',
                    color: '#f1f5f9',
                  }}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { fullMap?: string } | undefined;
                    return row?.fullMap || '';
                  }}
                />
                <Bar dataKey="matches" name="Matches" radius={[3, 3, 0, 0]} maxBarSize={24}>
                  {analytics.mapChartData.map((entry, idx) => (
                    <Cell key={entry.fullMap} fill={MAP_BAR_COLORS[idx % MAP_BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Damage per Match + Average Reference Line */}
        <div className="rounded-lg border border-slate-800 bg-[#0b1324] p-2">
          <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-200">
            <span>DAMAGE PER MATCH</span>
            <span className="font-mono text-[9px] text-rose-300 tabular-nums">AVG {analytics.avgDamage}</span>
          </div>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.damageChartData} margin={{ top: 6, right: 6, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090f1d',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '10px',
                    color: '#f1f5f9',
                  }}
                />
                <ReferenceLine y={analytics.avgDamage} stroke="#fb7185" strokeDasharray="4 2" />
                <Bar dataKey="damage" name="Damage" fill="#06b6d4" radius={[3, 3, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
