import React, { useMemo } from 'react';

interface ClanBadgeProps {
  clan?: string;
  compact?: boolean;
  showTag?: boolean;
}

const CLAN_PALETTES = [
  { bg: '#1e293b', stroke: '#d97706', accent: '#fbbf24', text: 'text-amber-300', border: 'border-amber-500/45 bg-amber-950/35' },
  { bg: '#172554', stroke: '#0284c7', accent: '#7dd3fc', text: 'text-sky-200', border: 'border-sky-500/45 bg-sky-950/35' },
  { bg: '#3b0a17', stroke: '#e11d48', accent: '#fda4af', text: 'text-rose-200', border: 'border-rose-500/45 bg-rose-950/35' },
  { bg: '#064e3b', stroke: '#10b981', accent: '#6ee7b7', text: 'text-emerald-200', border: 'border-emerald-500/45 bg-emerald-950/35' },
  { bg: '#2e1065', stroke: '#8b5cf6', accent: '#c4b5fd', text: 'text-violet-200', border: 'border-violet-500/45 bg-violet-950/35' },
  { bg: '#292524', stroke: '#a8a29e', accent: '#f59e0b', text: 'text-stone-200', border: 'border-stone-500/45 bg-stone-900/60' },
] as const;

function hashClanName(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const ClanBadge: React.FC<ClanBadgeProps> = ({ clan, compact = false, showTag = true }) => {
  const cleanClan = (clan || '').trim().toUpperCase();

  const design = useMemo(() => {
    if (!cleanClan) return null;
    const h = hashClanName(cleanClan);
    const palette = CLAN_PALETTES[h % CLAN_PALETTES.length];
    const outerShape = (h >>> 4) % 5;
    const innerGlyph = (h >>> 8) % 6;
    const rotateDeg = ((h >>> 12) % 2) * 180;
    return { palette, outerShape, innerGlyph, rotateDeg };
  }, [cleanClan]);

  if (!cleanClan || !design) return null;

  const sizePx = compact ? 14 : 16;

  return (
    <span
      title={`Clan: ${cleanClan}`}
      className={`inline-flex shrink-0 items-center gap-1 rounded border px-1 py-0.5 leading-none ${design.palette.border}`}
    >
      <svg
        width={sizePx}
        height={sizePx}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer Shield / Crest Silhouette */}
        {design.outerShape === 0 && (
          <path
            d="M12 2L20 5.5V12.5C20 17.2 16.5 20.6 12 22C7.5 20.6 4 17.2 4 12.5V5.5L12 2Z"
            fill={design.palette.bg}
            stroke={design.palette.stroke}
            strokeWidth="1.9"
          />
        )}
        {design.outerShape === 1 && (
          <polygon
            points="12,2 21,7 21,17 12,22 3,17 3,7"
            fill={design.palette.bg}
            stroke={design.palette.stroke}
            strokeWidth="1.9"
          />
        )}
        {design.outerShape === 2 && (
          <polygon
            points="12,2 22,12 12,22 2,12"
            fill={design.palette.bg}
            stroke={design.palette.stroke}
            strokeWidth="1.9"
          />
        )}
        {design.outerShape === 3 && (
          <path
            d="M4 4H20V13L12 22L4 13V4Z"
            fill={design.palette.bg}
            stroke={design.palette.stroke}
            strokeWidth="1.9"
          />
        )}
        {design.outerShape === 4 && (
          <circle
            cx="12"
            cy="12"
            r="9.2"
            fill={design.palette.bg}
            stroke={design.palette.stroke}
            strokeWidth="1.9"
          />
        )}

        {/* Inner Deterministic Emblem Glyph */}
        <g transform={`rotate(${design.rotateDeg} 12 12)`}>
          {design.innerGlyph === 0 && (
            <path d="M12 6.5L16.5 14.5H7.5L12 6.5Z" fill={design.palette.accent} />
          )}
          {design.innerGlyph === 1 && (
            <path d="M7 9.5L12 6L17 9.5L15 16H9L7 9.5Z" fill={design.palette.accent} />
          )}
          {design.innerGlyph === 2 && (
            <>
              <path d="M7.5 14.5L12 9L16.5 14.5" stroke={design.palette.accent} strokeWidth="2.1" strokeLinecap="round" />
              <path d="M8.5 11L12 7L15.5 11" stroke={design.palette.stroke} strokeWidth="1.6" strokeLinecap="round" />
            </>
          )}
          {design.innerGlyph === 3 && (
            <polygon points="12,6.5 14,10.5 18,12 14,13.5 12,17.5 10,13.5 6,12 10,10.5" fill={design.palette.accent} />
          )}
          {design.innerGlyph === 4 && (
            <>
              <rect x="8.5" y="8.5" width="7" height="7" transform="rotate(45 12 12)" fill={design.palette.accent} />
              <circle cx="12" cy="12" r="2" fill={design.palette.bg} />
            </>
          )}
          {design.innerGlyph === 5 && (
            <path d="M12 6L14.5 11H11.5L13.5 18L9.5 12H12L12 6Z" fill={design.palette.accent} />
          )}
        </g>
      </svg>

      {showTag && (
        <span
          className={`max-w-[68px] truncate font-['Chakra_Petch'] font-bold tracking-wider ${
            compact ? 'text-[8px]' : 'text-[9px]'
          } ${design.palette.text}`}
        >
          [{cleanClan}]
        </span>
      )}
    </span>
  );
};
