import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Radio } from 'lucide-react';

type RadioStatus = 'off' | 'connecting' | 'live' | 'denied' | 'unsupported';

interface VoiceRadioIndicatorProps {
  callsign?: string;
}

const SPEAKING_THRESHOLD = 0.065;

export const VoiceRadioIndicator: React.FC<VoiceRadioIndicatorProps> = ({ callsign = 'SQUAD COMMS' }) => {
  const [status, setStatus] = useState<RadioStatus>('off');
  const [audioLevel, setAudioLevel] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothedRef = useRef(0);
  const lastEmitRef = useRef(0);

  const teardownMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    smoothedRef.current = 0;
    setAudioLevel(0);
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      teardownMic();
    };
  }, [teardownMic]);

  const startMic = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported');
      return;
    }

    setStatus('connecting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) {
        stream.getTracks().forEach((t) => t.stop());
        setStatus('unsupported');
        return;
      }

      const ctx = new AC();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      setStatus('live');

      const data = new Uint8Array(analyser.fftSize);
      const sampleLoop = (now: number) => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(data);

        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        // Scale typical voice RMS (~0.02..0.28) into crisp 0..1 visual meter
        const scaled = Math.min(1, rms * 4.4);
        smoothedRef.current = smoothedRef.current * 0.62 + scaled * 0.38;

        if (now - lastEmitRef.current >= 45) {
          lastEmitRef.current = now;
          const level = smoothedRef.current;
          setAudioLevel(level);
          setIsSpeaking(level >= SPEAKING_THRESHOLD);
        }

        rafRef.current = requestAnimationFrame(sampleLoop);
      };

      rafRef.current = requestAnimationFrame(sampleLoop);
    } catch {
      teardownMic();
      setStatus('denied');
    }
  }, [teardownMic]);

  const handleToggle = () => {
    if (status === 'live' || status === 'connecting') {
      teardownMic();
      setStatus('off');
    } else {
      void startMic();
    }
  };

  const ringScale = isSpeaking ? 1 + audioLevel * 0.42 : 1;
  const ringOpacity = isSpeaking ? Math.min(0.85, 0.28 + audioLevel * 0.65) : 0;

  const barMultipliers = [0.55, 0.92, 1.0, 0.72];

  const statusLabel =
    status === 'live'
      ? isSpeaking
        ? `${callsign} TX`
        : 'RADIO LIVE'
      : status === 'connecting'
        ? 'LINKING...'
        : status === 'denied'
          ? 'MIC BLOCKED'
          : status === 'unsupported'
            ? 'NO MIC'
            : 'RADIO OFF';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={status === 'live' ? 'Mute squad voice radio' : 'Enable squad voice radio'}
      title={
        status === 'denied'
          ? 'Microphone permission denied — click to retry'
          : status === 'live'
            ? 'Voice Radio Active — click to mute'
            : 'Click to activate Voice Radio microphone'
      }
      className={`pointer-events-auto relative flex items-center gap-1 rounded border px-1.5 py-1 text-left transition-colors active:scale-95 ${
        status === 'live' && isSpeaking
          ? 'border-emerald-400 bg-[#071f1b]/95 text-emerald-200'
          : status === 'live'
            ? 'border-cyan-500/60 bg-[#090f1d]/92 text-cyan-200'
            : status === 'denied'
              ? 'border-rose-500/60 bg-[#1a0b12]/92 text-rose-300'
              : 'border-slate-700 bg-[#090f1d]/92 text-slate-300 hover:border-amber-400/70'
      }`}
    >
      {/* Reactive Pulse Ring around Radio Icon */}
      <span className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-900/90">
        {status === 'live' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded border border-emerald-400 transition-transform duration-75"
            style={{
              transform: `scale(${ringScale.toFixed(3)})`,
              opacity: ringOpacity,
            }}
          />
        )}
        {status === 'live' ? (
          isSpeaking ? (
            <Radio className="h-3 w-3 text-emerald-300" />
          ) : (
            <Mic className="h-3 w-3 text-cyan-300" />
          )
        ) : (
          <MicOff className={`h-3 w-3 ${status === 'denied' ? 'text-rose-400' : 'text-slate-400'}`} />
        )}
      </span>

      <div className="flex flex-col leading-none">
        <span className="max-w-[64px] truncate font-['Chakra_Petch'] text-[8px] font-bold tracking-wider sm:text-[9px]">
          {statusLabel}
        </span>

        {/* Real-time 4-bar audio level meter */}
        <div className="mt-0.5 flex h-2 items-end gap-[1.5px]" aria-hidden="true">
          {barMultipliers.map((mult, idx) => {
            const barScale =
              status === 'live'
                ? Math.max(0.18, Math.min(1, audioLevel * mult * 1.18 + (isSpeaking ? 0.14 : 0)))
                : 0.16;
            return (
              <span
                key={idx}
                className={`h-full w-[3px] origin-bottom rounded-xs transition-transform duration-75 ${
                  status === 'live'
                    ? isSpeaking
                      ? 'bg-emerald-400'
                      : 'bg-cyan-400/55'
                    : status === 'denied'
                      ? 'bg-rose-500/40'
                      : 'bg-slate-600/60'
                }`}
                style={{ transform: `scaleY(${barScale.toFixed(3)})` }}
              />
            );
          })}
        </div>
      </div>
    </button>
  );
};
