import React from 'react';
import { getRankForLevel } from '../game/config.ts';

export type RankTierKey =
  | 'rookie'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'heroic';

export interface RankTierMeta {
  key: RankTierKey;
  tierName: string;
  label: string;
  minLevel: number;
  nextTierLabel: string | null;
  nextTierLevel: number | null;
  primary: string;
  highlight: string;
  shadow: string;
  textClass: string;
  accentBarClass: string;
  stars: number;
}

export const RANK_TIER_LADDER: Array<{ key: RankTierKey; name: string; minLevel: number; color: string }> = [
  { key: 'bronze', name: 'Bronze', minLevel: 1, color: '#cd7f32' },
  { key: 'silver', name: 'Silver', minLevel: 3, color: '#cbd5e1' },
  { key: 'gold', name: 'Gold', minLevel: 5, color: '#f59e0b' },
  { key: 'platinum', name: 'Platinum', minLevel: 6, color: '#22d3ee' },
  { key: 'diamond', name: 'Diamond', minLevel: 8, color: '#60a5fa' },
  { key: 'heroic', name: 'Heroic', minLevel: 10, color: '#f43f5e' },
];

export function getRankTierMeta(level: number): RankTierMeta {
  const safeLevel = Math.max(0, Math.floor(level));
  const rawLabel = getRankForLevel(safeLevel);
  const formattedLabel = rawLabel
    .split(' ')
    .map((w) => (w === 'I' || w === 'II' ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .join(' ');

  if (safeLevel <= 0) {
    return {
      key: 'rookie',
      tierName: 'Rookie',
      label: formattedLabel,
      minLevel: 0,
      nextTierLabel: 'Bronze I',
      nextTierLevel: 1,
      primary: '#64748b',
      highlight: '#cbd5e1',
      shadow: '#1e293b',
      textClass: 'text-slate-300',
      accentBarClass: 'bg-slate-400',
      stars: 1,
    };
  }
  if (safeLevel <= 2) {
    return {
      key: 'bronze',
      tierName: 'Bronze',
      label: formattedLabel,
      minLevel: 1,
      nextTierLabel: safeLevel === 1 ? 'Bronze II' : 'Silver I',
      nextTierLevel: safeLevel + 1,
      primary: '#c87533',
      highlight: '#f4b982',
      shadow: '#43200a',
      textClass: 'text-orange-300',
      accentBarClass: 'bg-orange-400',
      stars: safeLevel === 1 ? 1 : 2,
    };
  }
  if (safeLevel <= 4) {
    return {
      key: 'silver',
      tierName: 'Silver',
      label: formattedLabel,
      minLevel: 3,
      nextTierLabel: safeLevel === 3 ? 'Silver II' : 'Gold I',
      nextTierLevel: safeLevel + 1,
      primary: '#94a3b8',
      highlight: '#f1f5f9',
      shadow: '#1e293b',
      textClass: 'text-slate-200',
      accentBarClass: 'bg-slate-300',
      stars: safeLevel === 3 ? 1 : 2,
    };
  }
  if (safeLevel === 5) {
    return {
      key: 'gold',
      tierName: 'Gold',
      label: formattedLabel,
      minLevel: 5,
      nextTierLabel: 'Platinum',
      nextTierLevel: 6,
      primary: '#d97706',
      highlight: '#fde68a',
      shadow: '#451a03',
      textClass: 'text-amber-300',
      accentBarClass: 'bg-amber-400',
      stars: 3,
    };
  }
  if (safeLevel <= 7) {
    return {
      key: 'platinum',
      tierName: 'Platinum',
      label: formattedLabel,
      minLevel: 6,
      nextTierLabel: 'Diamond',
      nextTierLevel: 8,
      primary: '#0891b2',
      highlight: '#a5f3fc',
      shadow: '#083344',
      textClass: 'text-cyan-300',
      accentBarClass: 'bg-cyan-400',
      stars: safeLevel === 6 ? 2 : 3,
    };
  }
  if (safeLevel <= 9) {
    return {
      key: 'diamond',
      tierName: 'Diamond',
      label: formattedLabel,
      minLevel: 8,
      nextTierLabel: 'Heroic',
      nextTierLevel: 10,
      primary: '#2563eb',
      highlight: '#bfdbfe',
      shadow: '#172554',
      textClass: 'text-sky-300',
      accentBarClass: 'bg-sky-400',
      stars: safeLevel === 8 ? 2 : 3,
    };
  }
  return {
    key: 'heroic',
    tierName: 'Heroic',
    label: formattedLabel,
    minLevel: 10,
    nextTierLabel: null,
    nextTierLevel: null,
    primary: '#e11d48',
    highlight: '#fde047',
    shadow: '#4c0519',
    textClass: 'text-rose-300',
    accentBarClass: 'bg-rose-500',
    stars: 3,
  };
}

interface RankEmblemSvgProps {
  meta: RankTierMeta;
  size: number;
}

const RankEmblemSvg: React.FC<RankEmblemSvgProps> = ({ meta, size }) => {
  const uid = React.useId();
  const gradId = `rank-grad-${meta.key}-${uid}`;
  const rimId = `rank-rim-${meta.key}-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={meta.highlight} />
          <stop offset="48%" stopColor={meta.primary} />
          <stop offset="100%" stopColor={meta.shadow} />
        </linearGradient>
        <linearGradient id={rimId} x1="24" y1="3" x2="24" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={meta.highlight} />
          <stop offset="100%" stopColor={meta.primary} />
        </linearGradient>
      </defs>

      {/* Tier-specific metallic outer crest */}
      {meta.key === 'rookie' && (
        <path
          d="M24 5L38 11V24C38 33 32 39.5 24 43C16 39.5 10 33 10 24V11L24 5Z"
          fill={`url(#${gradId})`}
          stroke={`url(#${rimId})`}
          strokeWidth="2.2"
        />
      )}

      {meta.key === 'bronze' && (
        <polygon
          points="24,4 40,12.5 40,31.5 24,44 8,31.5 8,12.5"
          fill={`url(#${gradId})`}
          stroke={`url(#${rimId})`}
          strokeWidth="2.2"
        />
      )}

      {meta.key === 'silver' && (
        <>
          <path d="M5 17L12 13V26L5 22V17Z" fill={meta.primary} opacity="0.85" />
          <path d="M43 17L36 13V26L43 22V17Z" fill={meta.primary} opacity="0.85" />
          <path
            d="M24 4L38 10.5V25C38 34 31.5 40 24 44C16.5 40 10 34 10 25V10.5L24 4Z"
            fill={`url(#${gradId})`}
            stroke={`url(#${rimId})`}
            strokeWidth="2.2"
          />
        </>
      )}

      {meta.key === 'gold' && (
        <>
          <path d="M4 15L12 11V28L4 23V15Z" fill={meta.highlight} opacity="0.9" />
          <path d="M44 15L36 11V28L44 23V15Z" fill={meta.highlight} opacity="0.9" />
          <path
            d="M24 3L39 10V26L24 44.5L9 26V10L24 3Z"
            fill={`url(#${gradId})`}
            stroke={`url(#${rimId})`}
            strokeWidth="2.3"
          />
        </>
      )}

      {meta.key === 'platinum' && (
        <>
          <polygon
            points="24,3 42,14 37,34 24,45 11,34 6,14"
            fill={`url(#${gradId})`}
            stroke={`url(#${rimId})`}
            strokeWidth="2.3"
          />
          <polygon
            points="24,8 36,16 32.5,31.5 24,39 15.5,31.5 12,16"
            fill={meta.shadow}
            fillOpacity="0.45"
            stroke={meta.highlight}
            strokeWidth="1.2"
          />
        </>
      )}

      {meta.key === 'diamond' && (
        <>
          <polygon
            points="24,3 43,19 24,45 5,19"
            fill={`url(#${gradId})`}
            stroke={`url(#${rimId})`}
            strokeWidth="2.3"
          />
          <polyline points="5,19 24,23 43,19" stroke={meta.highlight} strokeWidth="1.3" opacity="0.8" />
          <line x1="24" y1="3" x2="24" y2="45" stroke={meta.highlight} strokeWidth="1.2" opacity="0.65" />
        </>
      )}

      {meta.key === 'heroic' && (
        <>
          <path d="M3 13L13 8V29L3 22V13Z" fill={meta.highlight} opacity="0.9" />
          <path d="M45 13L35 8V29L45 22V13Z" fill={meta.highlight} opacity="0.9" />
          <path
            d="M24 3L39 10L36 31L24 45L12 31L9 10L24 3Z"
            fill={`url(#${gradId})`}
            stroke={meta.highlight}
            strokeWidth="2.4"
          />
        </>
      )}

      {/* Inner Emblem Insignia */}
      {(meta.key === 'rookie' || meta.key === 'bronze') && (
        <>
          <path
            d="M17 25L24 18L31 25"
            stroke={meta.highlight}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {meta.stars >= 2 && (
            <path
              d="M18.5 31L24 25.5L29.5 31"
              stroke={meta.highlight}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.9"
            />
          )}
        </>
      )}

      {meta.key === 'silver' && (
        <>
          <polygon points="24,13 27,20 34,20.5 28.5,25 30.2,32 24,28.2 17.8,32 19.5,25 14,20.5 21,20" fill={meta.highlight} />
        </>
      )}

      {meta.key === 'gold' && (
        <path
          d="M15 29L17 17L24 22L31 17L33 29H15Z"
          fill={meta.highlight}
          stroke={meta.shadow}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}

      {meta.key === 'platinum' && (
        <polygon points="24,13 31.5,23.5 24,34 16.5,23.5" fill={meta.highlight} />
      )}

      {meta.key === 'diamond' && (
        <polygon points="24,12 29,21 24,32 19,21" fill="#ffffff" fillOpacity="0.9" />
      )}

      {meta.key === 'heroic' && (
        <path
          d="M15 28L16.5 16L24 21.5L31.5 16L33 28H15ZM24 11L26 15.5L24 17.5L22 15.5L24 11Z"
          fill={meta.highlight}
          stroke={meta.shadow}
          strokeWidth="1"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

interface RankBadgeProps {
  level: number;
  variant?: 'card' | 'inline';
}

export const RankBadge: React.FC<RankBadgeProps> = ({ level, variant = 'inline' }) => {
  const meta = getRankTierMeta(level);
  const safeLevel = Math.max(0, Math.floor(level));

  if (variant === 'inline') {
    return (
      <span
        title={`${meta.label} (Level ${safeLevel})`}
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-['Chakra_Petch'] text-[10px] font-bold"
      >
        <RankEmblemSvg meta={meta} size={16} />
        <span className={meta.textClass}>{meta.label}</span>
      </span>
    );
  }

  const levelsToNext = meta.nextTierLevel !== null ? Math.max(1, meta.nextTierLevel - safeLevel) : 0;
  const activeTierIdx = RANK_TIER_LADDER.findIndex((t) => t.key === meta.key);

  return (
    <div
      className="rounded-lg border border-slate-800 bg-[#0b1324] p-3"
      aria-label={`Rank tier ${meta.label}, level ${safeLevel}`}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-[#070c17]"
        >
          <RankEmblemSvg meta={meta} size={44} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <div className="truncate font-['Chakra_Petch'] text-base font-bold tracking-wide text-white">
              {meta.label}
            </div>
            <span className="shrink-0 font-mono text-xs font-semibold text-slate-300 tabular-nums">
              Level {safeLevel}
            </span>
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
            <span className={`font-semibold ${meta.textClass}`}>{meta.tierName} Tier</span>
            <span aria-hidden="true">·</span>
            {meta.nextTierLabel ? (
              <span className="tabular-nums">
                {levelsToNext} {levelsToNext === 1 ? 'level' : 'levels'} to {meta.nextTierLabel}
              </span>
            ) : (
              <span>Top Apex Division</span>
            )}
          </div>

          {/* Clean 6-tier visual progression ladder */}
          <div className="mt-2.5 grid grid-cols-6 gap-1" aria-label="Rank progression tiers">
            {RANK_TIER_LADDER.map((step, idx) => {
              const reached = safeLevel >= step.minLevel;
              const isCurrent = idx === activeTierIdx;
              return (
                <div key={step.key} className="flex flex-col gap-1">
                  <div
                    className="h-1.5 w-full rounded-full transition-colors"
                    style={{
                      backgroundColor: reached ? step.color : '#1e293b',
                      opacity: isCurrent ? 1 : reached ? 0.72 : 0.45,
                    }}
                  />
                  <span
                    className={`truncate text-center text-[9px] font-medium ${
                      isCurrent ? 'font-bold text-white' : reached ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {step.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
