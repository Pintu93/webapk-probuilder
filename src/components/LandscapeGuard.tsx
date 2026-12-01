import React, { useEffect, useState } from 'react';
import { Maximize2, Smartphone, X } from 'lucide-react';

interface LandscapeGuardProps {
  onRequestLandscapeFullscreen: () => void;
}

export const LandscapeGuard: React.FC<LandscapeGuardProps> = ({
  onRequestLandscapeFullscreen,
}) => {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
      if (!portrait) setDismissed(false);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isPortraitMobile || dismissed) return null;

  return (
    <div className="pointer-events-none fixed inset-x-2 top-12 z-40 flex justify-center">
      <div className="pointer-events-auto flex w-full max-w-xs items-center justify-between gap-2 rounded-md border border-amber-500/50 bg-[#0b1222]/95 px-2.5 py-1.5 text-left shadow-xl">
        <div className="flex min-w-0 items-center gap-1.5">
          <Smartphone className="h-3.5 w-3.5 shrink-0 rotate-90 text-amber-400" />
          <span className="truncate text-[10px] font-semibold text-slate-200">
            Best in landscape fullscreen
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              onRequestLandscapeFullscreen();
              setDismissed(true);
            }}
            className="flex items-center gap-1 rounded bg-amber-400 px-2 py-1 font-['Chakra_Petch'] text-[9px] font-extrabold tracking-wider text-slate-950"
          >
            <Maximize2 className="h-2.5 w-2.5" />
            ROTATE
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss orientation hint"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
