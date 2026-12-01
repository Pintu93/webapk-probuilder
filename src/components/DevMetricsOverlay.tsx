import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { EngineTelemetry } from '../game/settings.ts';

interface DevMetricsOverlayProps {
  visible: boolean;
  getTelemetry: () => EngineTelemetry;
  onClose: () => void;
}

interface PerformanceMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

export const DevMetricsOverlay: React.FC<DevMetricsOverlayProps> = ({
  visible,
  getTelemetry,
  onClose,
}) => {
  const [telemetry, setTelemetry] = useState<EngineTelemetry>({
    fps: 60,
    frameTimeMs: 16.7,
    drawCalls: 0,
    triangles: 0,
  });
  const [memUsedMb, setMemUsedMb] = useState<number | null>(null);
  const [memTotalMb, setMemTotalMb] = useState<number | null>(null);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [pingOffline, setPingOffline] = useState(false);

  // Poll FPS, render stats, and JS Heap Memory every 250ms while visible
  useEffect(() => {
    if (!visible) return;
    const samplePerf = () => {
      setTelemetry(getTelemetry());
      const perfMem = (performance as unknown as { memory?: PerformanceMemory }).memory;
      if (perfMem && typeof perfMem.usedJSHeapSize === 'number') {
        setMemUsedMb(Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10);
        setMemTotalMb(Math.round((perfMem.totalJSHeapSize / (1024 * 1024)) * 10) / 10);
      } else {
        setMemUsedMb(null);
        setMemTotalMb(null);
      }
    };
    samplePerf();
    const id = window.setInterval(samplePerf, 250);
    return () => window.clearInterval(id);
  }, [visible, getTelemetry]);

  // Measure live network round-trip ping against /api/ping every 2 seconds while visible
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;

    const measurePing = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!cancelled) {
          setPingOffline(true);
          setPingMs(null);
        }
        return;
      }
      const t0 = performance.now();
      try {
        const res = await fetch('/api/ping', { cache: 'no-store' });
        if (!res.ok) throw new Error('ping_failed');
        const elapsed = Math.max(1, Math.round(performance.now() - t0));
        if (!cancelled) {
          setPingOffline(false);
          setPingMs(elapsed);
        }
      } catch {
        if (!cancelled) {
          setPingOffline(true);
          setPingMs(null);
        }
      }
    };

    void measurePing();
    const id = window.setInterval(() => void measurePing(), 2000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [visible]);

  if (!visible) return null;

  const fpsColor =
    telemetry.fps >= 50
      ? 'text-emerald-400'
      : telemetry.fps >= 30
        ? 'text-amber-300'
        : 'text-rose-400';

  const pingColor = pingOffline
    ? 'text-rose-400'
    : pingMs !== null && pingMs < 80
      ? 'text-emerald-400'
      : pingMs !== null && pingMs < 180
        ? 'text-amber-300'
        : 'text-rose-400';

  return (
    <div
      className="pointer-events-auto fixed left-1/2 top-2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-md border border-emerald-500/45 bg-[#060a12]/92 px-3 py-1 font-mono text-[10px] tabular-nums text-slate-200 shadow-xl sm:text-[11px]"
      role="status"
      aria-label="Developer performance metrics"
    >
      <span className="font-bold tracking-wider text-emerald-300">DEV</span>
      <span className="text-slate-600">|</span>
      <span>
        FPS <strong className={fpsColor}>{telemetry.fps}</strong>{' '}
        <span className="text-slate-400">({telemetry.frameTimeMs.toFixed(1)}ms)</span>
      </span>
      <span className="text-slate-600">|</span>
      <span>
        MEM{' '}
        <strong className="text-cyan-300">
          {memUsedMb !== null
            ? `${memUsedMb}${memTotalMb ? `/${memTotalMb}` : ''} MB`
            : 'N/A'}
        </strong>
      </span>
      <span className="text-slate-600">|</span>
      <span>
        PING{' '}
        <strong className={pingColor}>
          {pingOffline ? 'OFFLINE' : pingMs !== null ? `${pingMs}ms` : '...'}
        </strong>
      </span>
      <span className="hidden text-slate-600 md:inline">|</span>
      <span className="hidden text-slate-400 md:inline">
        DC {telemetry.drawCalls} • TRI {Math.round(telemetry.triangles / 1000)}k
      </span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Hide developer metrics"
        className="ml-1 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
};
