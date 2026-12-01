import React, { useState } from 'react';
import { Fingerprint, Flame, LogIn, Play, ShieldCheck, User, Volume2, VolumeX } from 'lucide-react';

interface LoginScreenProps {
  initialCallsign: string;
  playerId: string;
  signingIn: boolean;
  authError: string | null;
  muted: boolean;
  onSignInWithGoogle: () => void;
  onContinueAsGuest: (callsign: string) => void;
  onToggleMute: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  initialCallsign,
  playerId,
  signingIn,
  authError,
  muted,
  onSignInWithGoogle,
  onContinueAsGuest,
  onToggleMute,
}) => {
  const [guestName, setGuestName] = useState(initialCallsign);

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned =
      guestName
        .toUpperCase()
        .replace(/[^A-Z0-9_ ]/g, '')
        .trim()
        .slice(0, 18) || 'CG_COMMANDER';
    onContinueAsGuest(cleaned);
  };

  return (
    <div className="mobile-safe-area fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-gradient-to-r from-[#050914]/92 via-[#070d1b]/70 to-[#050914]/94 p-2.5 sm:p-5">
      {/* Compact Top Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-amber-400/60 bg-amber-500/20 text-amber-400">
            <Flame className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate font-['Chakra_Petch'] text-xs font-bold tracking-[0.18em] text-amber-400 sm:text-sm">
              CHHATTISGARH FIRE
            </div>
            <div className="truncate text-[9px] font-semibold tracking-widest text-slate-400">
              100-PLAYER 3D BATTLE ROYALE
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="shrink-0 rounded border border-slate-700 bg-[#0b1222]/92 p-1.5 text-slate-200 transition hover:border-amber-400 hover:text-amber-300"
          aria-label="Toggle sound"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-amber-400" />}
        </button>
      </div>

      {/* Main Responsive Split (stacks on portrait phones, side-by-side on landscape/tablets/desktop) */}
      <div className="mx-auto my-auto grid w-full max-w-4xl items-center gap-3 py-2 sm:grid-cols-[1.1fr_0.95fr] sm:gap-4">
        {/* Left: Crisp Esports Branding */}
        <div className="flex flex-col gap-1.5 sm:gap-2">
          <div className="inline-flex w-fit max-w-full items-center gap-1 rounded border border-cyan-400/40 bg-[#0b1222]/90 px-2 py-0.5 text-[8px] font-bold tracking-[0.12em] text-cyan-300 sm:text-[9px]">
            <ShieldCheck className="h-3 w-3 shrink-0" />
            <span className="truncate">9-DISTRICT MEGA WORLD • RAILWAY • 12 HEROES</span>
          </div>
          <h1 className="font-['Chakra_Petch'] text-xl font-extrabold leading-tight tracking-wider text-white sm:text-2xl md:text-3xl">
            CHHATTISGARH <span className="text-amber-400">FIRE</span>
          </h1>
          <p className="hidden max-w-sm text-[11px] leading-relaxed text-slate-300 sm:block [@media(max-height:460px)]:hidden">
            Drop into 9 interconnected zones with tier-based loot chests, dynamic weather, trains, multi-seat vehicles,
            and 2x/4x/8x tactical optics.
          </p>

          <div className="grid max-w-sm grid-cols-3 gap-1.5 pt-0.5 font-['Chakra_Petch'] [@media(max-height:430px)]:hidden">
            <div className="rounded border border-slate-700/80 bg-[#090f1d]/90 px-2 py-1">
              <div className="text-[11px] font-bold text-amber-400 sm:text-xs">100P BR</div>
              <div className="text-[8px] tracking-wider text-slate-400">SMART BOTS</div>
            </div>
            <div className="rounded border border-slate-700/80 bg-[#090f1d]/90 px-2 py-1">
              <div className="text-[11px] font-bold text-cyan-300 sm:text-xs">16 RIGS</div>
              <div className="text-[8px] tracking-wider text-slate-400">TRAIN &amp; UFO</div>
            </div>
            <div className="rounded border border-slate-700/80 bg-[#090f1d]/90 px-2 py-1">
              <div className="text-[11px] font-bold text-emerald-400 sm:text-xs">12 HEROES</div>
              <div className="text-[8px] tracking-wider text-slate-400">104+ ARSENAL</div>
            </div>
          </div>
        </div>

        {/* Right: Compact Tactical Login Card */}
        <div className="w-full rounded-lg border border-slate-700/90 bg-[#090f1d]/95 p-3 shadow-2xl sm:p-4">
          <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5">
            <div className="min-w-0">
              <h2 className="font-['Chakra_Petch'] text-xs font-bold tracking-[0.14em] text-white sm:text-sm">
                OPERATOR LOGIN
              </h2>
              <p className="truncate text-[9px] text-slate-400">
                Permanent Player ID assigned automatically
              </p>
            </div>
            <User className="h-4 w-4 shrink-0 text-amber-400" />
          </div>

          <div className="mb-2 flex items-center justify-between gap-2 rounded border border-cyan-500/30 bg-[#070d1a] px-2.5 py-1.5">
            <span className="flex items-center gap-1.5 text-[9px] font-bold tracking-wider text-slate-400">
              <Fingerprint className="h-3 w-3 shrink-0 text-cyan-400" />
              PERMANENT ID
            </span>
            <span className="truncate font-mono text-[10px] font-bold tracking-wider text-cyan-300">{playerId}</span>
          </div>

          {authError && (
            <div className="mb-2 rounded border border-rose-500/50 bg-rose-950/70 px-2.5 py-1.5 text-[10px] font-semibold text-rose-200">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={onSignInWithGoogle}
            disabled={signingIn}
            className="flex w-full items-center justify-center gap-1.5 rounded bg-amber-400 px-3 py-2 font-['Chakra_Petch'] text-[11px] font-extrabold tracking-[0.14em] text-slate-950 transition hover:bg-amber-300 active:scale-[0.99] disabled:opacity-60"
          >
            <LogIn className="h-3.5 w-3.5" />
            {signingIn ? 'CONNECTING GOOGLE...' : 'SIGN IN WITH GOOGLE'}
          </button>

          <div className="my-2 flex items-center gap-2">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-[9px] font-bold tracking-widest text-slate-500">OR QUICK DEPLOY</span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          <form onSubmit={handleGuestSubmit} className="flex flex-col gap-1.5">
            <label className="block">
              <span className="mb-0.5 block text-[9px] font-bold tracking-wider text-slate-400">
                OPERATOR CALLSIGN
              </span>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                maxLength={18}
                placeholder="CG_COMMANDER"
                className="w-full rounded border border-slate-700 bg-[#0d1526] px-2.5 py-1.5 font-['Chakra_Petch'] text-[11px] font-bold tracking-wider text-slate-100 outline-none transition focus:border-amber-400"
              />
            </label>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded border border-cyan-400/55 bg-[#0e1b30] px-3 py-2 font-['Chakra_Petch'] text-[11px] font-bold tracking-[0.14em] text-cyan-200 transition hover:border-cyan-300 hover:bg-[#132440] active:scale-[0.99]"
            >
              <Play className="h-3 w-3 fill-cyan-300 text-cyan-300" />
              PLAY AS GUEST
            </button>
          </form>
        </div>
      </div>

      {/* Minimal Footer */}
      <div className="flex shrink-0 items-center justify-between text-[9px] font-semibold tracking-wider text-slate-500 [@media(max-height:420px)]:hidden">
        <span>TOUCH + KEYBOARD + MOUSE</span>
        <span>3D MOBILE ENGINE READY</span>
      </div>
    </div>
  );
};
