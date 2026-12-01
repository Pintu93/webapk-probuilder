import { apiClient } from './apiClient.ts';

export type AntiCheatVerdict = 'VERIFIED' | 'WARNING' | 'FLAGGED';

export interface AntiCheatTelemetrySample {
  hp: number;
  maxHp: number;
  armorHp: number;
  maxArmorHp: number;
  ammo: number;
  magSize: number;
  speedKmh: number;
  kills: number;
  inVehicle: boolean;
  matchStage: string;
  x: number;
  z: number;
}

export interface AntiCheatStatusUpdate {
  sessionId: string;
  status: AntiCheatVerdict;
  seq: number;
  flags: string[];
  lastHeartbeatAt: number;
}

const SUSPICIOUS_GLOBAL_KEYS = [
  '__CHEAT__',
  '__SPEEDHACK__',
  '__AIMBOT__',
  '__WALLHACK__',
  '__GODMODE__',
  '__MEMORY_PATCH__',
  'cheatEngine',
  'speedHackMultiplier',
  'cgFireCheat',
];

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 24);
  }
  return `ac_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

async function computeIntegrityDigest(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const encoded = new TextEncoder().encode(input);
      const buf = await crypto.subtle.digest('SHA-256', encoded);
      const bytes = new Uint8Array(buf);
      let hex = '';
      for (let i = 0; i < bytes.length; i++) {
        hex += bytes[i].toString(16).padStart(2, '0');
      }
      return hex;
    } catch {
      // Fallback below
    }
  }
  // Synchronous FNV-1a 64-bit style dual digest fallback
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Client-side Anti-Cheat Monitor:
 * - Scans runtime globals & native timer functions for memory/hook tampering patterns
 * - Compares performance.now() vs Date.now() deltas for speedhack / time-dilation detection
 * - Validates player telemetry invariants (HP, armor, ammo, velocity bounds)
 * - Dispatches cryptographic challenge-response heartbeats to /api/anticheat/heartbeat
 */
export class AntiCheatMonitor {
  public readonly sessionId: string;
  private seq = 0;
  private challenge = '';
  private timerId: number | null = null;
  private sampleProvider: () => AntiCheatTelemetrySample | null;
  private tokenProvider: () => Promise<string | null>;
  private onUpdate: (update: AntiCheatStatusUpdate) => void;

  private lastDateNow = Date.now();
  private lastPerfNow = performance.now();
  private driftStrikes = 0;
  private inflight = false;
  private disposed = false;

  constructor(options: {
    sessionId?: string;
    getSample: () => AntiCheatTelemetrySample | null;
    getToken: () => Promise<string | null>;
    onUpdate: (update: AntiCheatStatusUpdate) => void;
  }) {
    this.sessionId = options.sessionId || createSessionId();
    this.sampleProvider = options.getSample;
    this.tokenProvider = options.getToken;
    this.onUpdate = options.onUpdate;
  }

  public start(intervalMs = 8000) {
    if (this.disposed) return;
    this.stop();
    this.lastDateNow = Date.now();
    this.lastPerfNow = performance.now();
    void this.sendHeartbeat();
    this.timerId = window.setInterval(() => {
      void this.sendHeartbeat();
    }, intervalMs);
  }

  public stop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public dispose() {
    this.disposed = true;
    this.stop();
  }

  private scanRuntimeMemory(sample: AntiCheatTelemetrySample): string[] {
    const flags: string[] = [];
    const win = window as unknown as Record<string, unknown>;

    // 1. Scan window namespace for known memory-modifier / cheat injection globals
    for (let i = 0; i < SUSPICIOUS_GLOBAL_KEYS.length; i++) {
      const k = SUSPICIOUS_GLOBAL_KEYS[i];
      if (win[k] !== undefined) {
        flags.push(`MEM_GLOBAL_${k.replace(/[^A-Z0-9_]/gi, '').toUpperCase().slice(0, 18)}`);
      }
    }

    // 2. Verify native timing function integrity (detect hooked timers / speedhack shims)
    try {
      const perfStr = Function.prototype.toString.call(performance.now);
      const dateStr = Function.prototype.toString.call(Date.now);
      if (!perfStr.includes('[native code]') || !dateStr.includes('[native code]')) {
        flags.push('TIMER_HOOK_DETECTED');
      }
    } catch {
      flags.push('TIMER_PROTO_TAMPER');
    }

    // 3. Compare monotonic performance.now() against wall-clock Date.now()
    const nowDate = Date.now();
    const nowPerf = performance.now();
    const dDate = nowDate - this.lastDateNow;
    const dPerf = nowPerf - this.lastPerfNow;
    this.lastDateNow = nowDate;
    this.lastPerfNow = nowPerf;

    if (!document.hidden && dDate >= 2500 && dPerf >= 500) {
      const ratio = dPerf / dDate;
      if (ratio > 1.55 || ratio < 0.55) {
        this.driftStrikes++;
        if (this.driftStrikes >= 2) {
          flags.push('CLIENT_SPEEDHACK_DRIFT');
        }
      } else {
        this.driftStrikes = Math.max(0, this.driftStrikes - 1);
      }
    }

    // 4. Player telemetry bounds check
    if (!Number.isFinite(sample.hp) || !Number.isFinite(sample.x) || !Number.isFinite(sample.z)) {
      flags.push('NAN_STATE_CORRUPTION');
    }
    if (sample.hp > sample.maxHp + 1) {
      flags.push('CLIENT_HP_OVERFLOW');
    }
    if (sample.armorHp > sample.maxArmorHp + 1) {
      flags.push('CLIENT_ARMOR_OVERFLOW');
    }
    if (sample.ammo > sample.magSize + 1) {
      flags.push('CLIENT_AMMO_OVERFLOW');
    }
    if (sample.speedKmh > 380) {
      flags.push('CLIENT_VELOCITY_OVERFLOW');
    }

    return flags;
  }

  public async sendHeartbeat(): Promise<void> {
    if (this.disposed || this.inflight) return;
    const sample = this.sampleProvider();
    if (!sample) return;

    this.inflight = true;
    try {
      const seq = ++this.seq;
      const clientTs = Date.now();
      const perfNow = Math.round(performance.now());
      const clientFlags = this.scanRuntimeMemory(sample);

      const digestInput = [
        this.sessionId,
        seq,
        this.challenge || 'init',
        perfNow,
        Math.round(sample.hp),
        Math.round(sample.armorHp),
        Math.round(sample.ammo),
        sample.kills,
        Math.round(sample.x),
        Math.round(sample.z),
        clientFlags.join(','),
      ].join('|');

      const digest = await computeIntegrityDigest(digestInput);
      const token = await this.tokenProvider().catch(() => null);

      const res = await apiClient.sendAntiCheatHeartbeat(
        {
          sessionId: this.sessionId,
          seq,
          clientTs,
          perfNow,
          tabHidden: Boolean(document.hidden),
          challenge: this.challenge,
          clientFlags,
          digest,
          stats: sample,
        },
        token
      );

      if (this.disposed) return;
      this.challenge = res.challenge;
      this.onUpdate({
        sessionId: this.sessionId,
        status: res.status,
        seq: res.seq,
        flags: res.flags,
        lastHeartbeatAt: Date.now(),
      });
    } catch {
      // Non-fatal network blip: keep playing smoothly without hanging frame loop
    } finally {
      this.inflight = false;
    }
  }
}
