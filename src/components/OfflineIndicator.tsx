import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed left-1/2 top-3 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-amber-400/60 bg-[#0b1222]/95 px-3 py-1.5 text-[11px] font-bold tracking-wider text-amber-300 shadow-lg">
      <WifiOff className="h-3.5 w-3.5" />
      OFFLINE PLAY MODE — LOCAL ASSETS ACTIVE
    </div>
  );
};
