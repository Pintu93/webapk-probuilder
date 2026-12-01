import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Coins, Sparkles, Target, X } from 'lucide-react';
import {
  formatMissionCountdown,
  formatMissionProgress,
  getCurrentCycleIndex,
  getMissionCycleRemainingMs,
  type DailyMissionState,
} from '../game/missions.ts';

interface MissionsModalProps {
  open: boolean;
  missions: DailyMissionState[];
  onClaim: (missionId: string) => void;
  onRefreshCycle?: () => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  open,
  missions,
  onClaim,
  onRefreshCycle,
  onClose,
}) => {
  const [remainingMs, setRemainingMs] = useState(() => getMissionCycleRemainingMs());

  useEffect(() => {
    if (!open) return;
    let lastCycle = getCurrentCycleIndex();
    const tick = () => {
      const nowCycle = getCurrentCycleIndex();
      setRemainingMs(getMissionCycleRemainingMs());
      if (nowCycle !== lastCycle) {
        lastCycle = nowCycle;
        onRefreshCycle?.();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [open, onRefreshCycle]);

  if (!open) return null;

  const completedCount = missions.filter((m) => m.progress >= m.target).length;
  const claimableCount = missions.filter((m) => m.progress >= m.target && !m.claimed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040710]/85 p-3">
      <div className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-amber-500/40 bg-[#090f1d] shadow-2xl">
        {/* Compact Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0c1426] px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded border border-amber-400/45 bg-amber-500/15 text-amber-300">
              <Target className="h-3.5 w-3.5" />
            </div>
            <div>
              <h2 className="font-['Chakra_Petch'] text-xs font-bold tracking-[0.14em] text-amber-400 sm:text-sm">
                TACTICAL MISSIONS (12H ROTATION)
              </h2>
              <p className="text-[9px] font-semibold tracking-wider text-slate-400">
                DONE {completedCount}/{missions.length}
                {claimableCount > 0 ? ` • ${claimableCount} READY` : ' • AUTO-CHANGES EVERY 12H'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-950/50 px-2 py-1 font-mono text-[9px] font-bold text-cyan-200 tabular-nums">
              <Clock className="h-3 w-3 text-cyan-400" />
              {formatMissionCountdown(remainingMs)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Missions"
              className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 transition hover:border-amber-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Compact Mission Grid */}
        <div className="grid gap-2 overflow-y-auto p-3 sm:grid-cols-2">
          {missions.map((m) => {
            const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
            const done = m.progress >= m.target;
            const canClaim = done && !m.claimed;

            return (
              <div
                key={m.id}
                className={`flex flex-col justify-between rounded border p-2.5 transition ${
                  canClaim
                    ? 'border-amber-400/75 bg-amber-500/10'
                    : m.claimed
                      ? 'border-emerald-500/35 bg-[#0b1724]'
                      : 'border-slate-800 bg-[#0d1527]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-['Chakra_Petch'] text-[11px] font-bold text-slate-100">{m.title}</div>
                    <span className="shrink-0 font-mono text-[9px] font-bold text-amber-300 tabular-nums">
                      {formatMissionProgress(m)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[9px] leading-snug text-slate-400">{m.description}</p>

                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded bg-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${
                        m.claimed ? 'bg-emerald-500' : done ? 'bg-amber-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[9px] font-bold tabular-nums">
                    <span className="flex items-center gap-0.5 text-amber-300">
                      <Coins className="h-2.5 w-2.5" />+{m.goldReward}
                    </span>
                    <span className="flex items-center gap-0.5 text-cyan-300">
                      <Sparkles className="h-2.5 w-2.5" />+{m.xpReward} XP
                    </span>
                  </div>

                  {m.claimed ? (
                    <span className="flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      CLAIMED
                    </span>
                  ) : canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaim(m.id)}
                      className="rounded bg-amber-400 px-2.5 py-0.5 font-['Chakra_Petch'] text-[9px] font-bold tracking-wider text-slate-950 transition active:scale-95 hover:bg-amber-300"
                    >
                      CLAIM
                    </button>
                  ) : (
                    <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[8px] font-bold text-slate-400 tabular-nums">
                      {pct}%
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
