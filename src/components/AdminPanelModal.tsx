import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  Gem,
  KeyRound,
  Lock,
  LogOut,
  Megaphone,
  RefreshCw,
  Server,
  Shield,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import type { FriendWithPresence, MatchRecordDoc } from '../lib/firestoreStore.ts';
import { ClanBadge } from './ClanBadge.tsx';

interface AdminStatusResponse {
  configured: boolean;
  source: 'env' | 'claimed' | 'none';
  authenticated: boolean;
  adminId: string | null;
}

interface AdminOverviewResponse {
  uptimeSec: number;
  memoryMb: number;
  nodeVersion: string;
  activeAdminSessions: number;
  authSource: 'env' | 'claimed';
  announcement: {
    message: string;
    updatedAt: number;
  };
  apkPackage: {
    appId: string;
    appName: string;
    shortName: string;
    display: string;
    orientation: string;
  };
  dbStats: {
    totalUsers: number;
    totalMatches: number;
    totalWorlds: number;
    recentUsers: Array<{
      id: number;
      callsign: string;
      level: number;
      gold: number;
      diamonds: number;
      selectedHero: string;
      updatedAt: string;
    }>;
  } | null;
}

interface AdminPanelModalProps {
  open: boolean;
  callsign: string;
  clan: string;
  playerId: string;
  level: number;
  gold: number;
  diamonds: number;
  friends: FriendWithPresence[];
  matchHistory: MatchRecordDoc[];
  devMetricsVisible: boolean;
  globalAnnouncement: string;
  onAnnouncementChange: (message: string) => void;
  onGrantResources: (grant: { gold?: number; diamonds?: number; xp?: number }) => void;
  onToggleDevMetrics: () => void;
  onOpenHudEditor: () => void;
  onClose: () => void;
}

type AdminTab = 'apk' | 'control' | 'system';

const FALLBACK_PUBLISHED_URL =
  'https://ais-pre-l6yvdjub4jfkggywe46qjl-966151731583.asia-southeast1.run.app';

const APK_BUILD_SCRIPT = `#!/usr/bin/env bash
set -euo pipefail

# CHHATTISGARH FIRE (CG FIRE) — Android APK Builder
# Requires: Node.js 18+, Java JDK 17+, Android SDK

npm install
npm run build
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
if [ ! -d "android" ]; then
  npx cap add android
fi
npx cap sync android
cd android && ./gradlew assembleDebug
echo "APK ready at: android/app/build/outputs/apk/debug/app-debug.apk"
`;

function formatUptime(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  callsign,
  clan,
  playerId,
  level,
  gold,
  diamonds,
  friends,
  matchHistory,
  devMetricsVisible,
  globalAnnouncement,
  onAnnouncementChange,
  onGrantResources,
  onToggleDevMetrics,
  onOpenHudEditor,
  onClose,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  // Admin session token is kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [adminIdInput, setAdminIdInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('apk');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  const [announcementDraft, setAnnouncementDraft] = useState(globalAnnouncement);
  const [broadcastBusy, setBroadcastBusy] = useState(false);
  const [broadcastNotice, setBroadcastNotice] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const liveUrl = useMemo(() => {
    if (typeof window === 'undefined') return FALLBACK_PUBLISHED_URL;
    const origin = window.location.origin;
    if (!origin || origin.includes('localhost') || origin.includes('127.0.0.1')) {
      return FALLBACK_PUBLISHED_URL;
    }
    return origin;
  }, []);

  const pwabuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(liveUrl)}`;

  useEffect(() => {
    setAnnouncementDraft(globalAnnouncement);
  }, [globalAnnouncement]);

  const fetchOverview = useCallback(async (token: string) => {
    setOverviewLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setStatus((prev) => (prev ? { ...prev, authenticated: false, adminId: null } : prev));
        setOverview(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as AdminOverviewResponse;
        setOverview(data);
        setAnnouncementDraft(data.announcement?.message ?? '');
      }
    } catch {
      // Non-blocking network error
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const fetchStatus = useCallback(
    async (tokenOverride?: string | null) => {
      setStatusLoading(true);
      setAuthError(null);
      const tokenToUse = tokenOverride !== undefined ? tokenOverride : adminToken;
      try {
        const res = await fetch('/api/admin/status', {
          headers: tokenToUse ? { Authorization: `Bearer ${tokenToUse}` } : undefined,
        });
        if (!res.ok) throw new Error('Unable to reach Admin server.');
        const data = (await res.json()) as AdminStatusResponse;
        setStatus(data);
        if (data.authenticated && tokenToUse) {
          void fetchOverview(tokenToUse);
        } else if (!data.authenticated && tokenToUse) {
          setAdminToken(null);
          setOverview(null);
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to reach Admin server.');
      } finally {
        setStatusLoading(false);
      }
    },
    [adminToken, fetchOverview]
  );

  useEffect(() => {
    if (open) {
      void fetchStatus();
    }
  }, [open, fetchStatus]);

  if (!open) return null;

  const isAuthenticated = Boolean(status?.authenticated && adminToken);
  const needsSetup = status !== null && !status.configured;

  const handleSetupClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmedId = adminIdInput.trim();
    if (trimmedId.length < 3) {
      setAuthError('Admin ID must be at least 3 characters.');
      return;
    }
    if (passwordInput.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: trimmedId, password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; adminId?: string; source?: 'claimed'; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not initialize Admin account.');
        return;
      }
      setAdminToken(data.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setStatus({
        configured: true,
        source: 'claimed',
        authenticated: true,
        adminId: data.adminId || trimmedId,
      });
      void fetchOverview(data.token);
    } catch {
      setAuthError('Network error while initializing Admin account.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmedId = adminIdInput.trim();
    if (!trimmedId || !passwordInput) {
      setAuthError('Enter your Admin ID and password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: trimmedId, password: passwordInput }),
      });
      const data = (await res.json()) as {
        token?: string;
        adminId?: string;
        source?: 'env' | 'claimed';
        error?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid Admin ID or password.');
        return;
      }
      setAdminToken(data.token);
      setPasswordInput('');
      setStatus({
        configured: true,
        source: data.source || 'claimed',
        authenticated: true,
        adminId: data.adminId || trimmedId,
      });
      void fetchOverview(data.token);
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Ignore logout network error
      }
    }
    setAdminToken(null);
    setOverview(null);
    setStatus((prev) => (prev ? { ...prev, authenticated: false, adminId: null } : prev));
  };

  const handlePublishAnnouncement = async (nextMessage: string) => {
    if (!adminToken) return;
    setBroadcastBusy(true);
    setBroadcastNotice(null);
    try {
      const res = await fetch('/api/admin/announcement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ message: nextMessage }),
      });
      if (res.status === 401) {
        setAdminToken(null);
        setStatus((prev) => (prev ? { ...prev, authenticated: false, adminId: null } : prev));
        return;
      }
      const data = (await res.json()) as { announcement?: { message: string; updatedAt: number }; error?: string };
      if (!res.ok) {
        setBroadcastNotice(data.error || 'Failed to update broadcast.');
        return;
      }
      const savedMsg = data.announcement?.message ?? '';
      setAnnouncementDraft(savedMsg);
      onAnnouncementChange(savedMsg);
      setBroadcastNotice(savedMsg ? 'Live lobby broadcast updated.' : 'Broadcast cleared.');
      void fetchOverview(adminToken);
    } catch {
      setBroadcastNotice('Network error updating broadcast.');
    } finally {
      setBroadcastBusy(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  const handleDownloadBuildScript = () => {
    const blob = new Blob([APK_BUILD_SCRIPT], { type: 'text/x-shellscript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'build-cg-fire-apk.sh';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040812]/90 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="CG Fire Admin Panel and Android APK Hub"
    >
      <div className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-amber-500/50 bg-[#090f1e] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0d1529] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-400/60 bg-amber-500/15 text-amber-300">
              {isAuthenticated ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            </div>
            <div>
              <h2 className="font-['Chakra_Petch'] text-xs font-extrabold tracking-[0.16em] text-amber-300 sm:text-sm">
                ADMIN PANEL &amp; ANDROID APK HUB
              </h2>
              <div className="text-[10px] text-slate-400">
                {isAuthenticated
                  ? `Signed in as ${status?.adminId} • ${status?.source === 'env' ? 'ENV SECRETS' : 'SERVER HASHED'}`
                  : needsSetup
                    ? 'First-run Admin Credential Setup'
                    : 'Protected Server Authentication'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-500/15 px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-rose-200 transition hover:bg-rose-500/25"
              >
                <LogOut className="h-3 w-3" />
                LOCK
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel"
              className="rounded-md border border-slate-700 bg-[#0f172a] p-1.5 text-slate-300 transition hover:border-amber-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {statusLoading && !status ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-xs text-slate-400">
            <RefreshCw className="h-5 w-5 animate-spin text-amber-400" />
            Connecting to Admin server...
          </div>
        ) : !isAuthenticated ? (
          <div className="overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-md rounded-xl border border-slate-800 bg-[#0c1324] p-5 shadow-xl">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-300">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-['Chakra_Petch'] text-sm font-bold tracking-wider text-white">
                    {needsSetup ? 'INITIALIZE ADMIN ACCOUNT' : 'ADMIN SIGN IN'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {needsSetup
                      ? 'Set your Admin ID & Password once to unlock the Admin Panel & APK Builder.'
                      : 'Verify your Admin ID and password to manage APK builds, broadcasts, and server tools.'}
                  </p>
                </div>
              </div>

              {needsSetup && (
                <div className="mt-3 rounded-lg border border-cyan-500/35 bg-cyan-950/35 px-3 py-2 text-[11px] leading-relaxed text-cyan-200">
                  Credentials are salted and hashed on the server and locked after first setup. For permanent production credentials across restarts, set{' '}
                  <code className="font-mono text-amber-300">ADMIN_ID</code> and{' '}
                  <code className="font-mono text-amber-300">ADMIN_PASSWORD</code> in Settings → Secrets.
                </div>
              )}

              <form onSubmit={needsSetup ? handleSetupClaim : handleLogin} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-slate-300">
                    ADMIN ID
                  </label>
                  <input
                    type="text"
                    value={adminIdInput}
                    onChange={(e) => setAdminIdInput(e.target.value)}
                    autoComplete="username"
                    placeholder="Enter Admin ID"
                    maxLength={40}
                    required
                    className="w-full rounded-lg border border-slate-700 bg-[#070c17] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-slate-300">
                    PASSWORD
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      autoComplete={needsSetup ? 'new-password' : 'current-password'}
                      placeholder="Enter Admin Password"
                      maxLength={64}
                      required
                      className="w-full rounded-lg border border-slate-700 bg-[#070c17] px-3 py-2 pr-9 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-300"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {needsSetup && (
                  <div>
                    <label className="mb-1 block text-[10px] font-bold tracking-wider text-slate-300">
                      CONFIRM PASSWORD
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Re-enter Admin Password"
                      maxLength={64}
                      required
                      className="w-full rounded-lg border border-slate-700 bg-[#070c17] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                )}

                {authError && (
                  <div className="rounded-lg border border-rose-500/45 bg-rose-950/60 px-3 py-2 text-[11px] text-rose-200">
                    {authError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 py-2.5 font-['Chakra_Petch'] text-xs font-extrabold tracking-[0.14em] text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
                >
                  <Shield className="h-4 w-4" />
                  {authSubmitting
                    ? 'VERIFYING...'
                    : needsSetup
                      ? 'SET CREDENTIALS & UNLOCK PANEL'
                      : 'UNLOCK ADMIN PANEL'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <>
            {/* Authenticated Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#0a1020] px-4 py-2">
              <button
                type="button"
                onClick={() => setActiveTab('apk')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-['Chakra_Petch'] text-[11px] font-bold tracking-wider transition ${
                  activeTab === 'apk'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'border border-slate-800 bg-[#0f172a] text-slate-300 hover:border-emerald-400/60 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                ANDROID APK &amp; APP INSTALL
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('control')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-['Chakra_Petch'] text-[11px] font-bold tracking-wider transition ${
                  activeTab === 'control'
                    ? 'bg-amber-400 text-slate-950'
                    : 'border border-slate-800 bg-[#0f172a] text-slate-300 hover:border-amber-400/60 hover:text-white'
                }`}
              >
                <Megaphone className="h-3.5 w-3.5" />
                LIVE CONTROL &amp; REWARDS
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('system')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-['Chakra_Petch'] text-[11px] font-bold tracking-wider transition ${
                  activeTab === 'system'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'border border-slate-800 bg-[#0f172a] text-slate-300 hover:border-cyan-400/60 hover:text-white'
                }`}
              >
                <Server className="h-3.5 w-3.5" />
                SERVER &amp; PLAYERS
              </button>
            </div>

            {/* Tab Content */}
            <div className="overflow-y-auto p-4">
              {/* TAB 1: ANDROID APK & APP INSTALL */}
              {activeTab === 'apk' && (
                <div className="space-y-3.5 text-xs">
                  {/* Package Metadata Banner */}
                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-[#0c1426] p-3 sm:grid-cols-4">
                    <div>
                      <div className="text-[9px] font-bold text-slate-400">ANDROID PACKAGE ID</div>
                      <div className="mt-0.5 truncate font-mono text-[11px] font-bold text-emerald-300">
                        {overview?.apkPackage.appId || 'com.cgfire.battleroyale'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold text-slate-400">APP DISPLAY</div>
                      <div className="mt-0.5 font-mono text-[11px] font-bold text-amber-300">
                        FULLSCREEN • LANDSCAPE
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold text-slate-400">PWA STATUS</div>
                      <div className="mt-0.5 font-mono text-[11px] font-bold text-cyan-300">
                        {isInstalled ? 'INSTALLED (STANDALONE)' : 'MANIFEST + SW READY'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] font-bold text-slate-400">APP ICON PACK</div>
                      <div className="mt-0.5 font-mono text-[11px] font-bold text-slate-100">
                        192px / 512px MASKABLE
                      </div>
                    </div>
                  </div>

                  {/* Option 1: PWABuilder Direct Cloud APK Generator */}
                  <div className="rounded-lg border border-amber-400/50 bg-amber-500/10 p-3.5">
                    <div className="font-['Chakra_Petch'] text-xs font-extrabold tracking-wider text-amber-300">
                      1. CONVERT &amp; DOWNLOAD SIGNED ANDROID .APK (PWABUILDER CLOUD)
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                      Generate a signed Android <strong className="text-white">.apk</strong> package directly from your live CHHATTISGARH FIRE build with zero Android Studio setup required:
                    </p>

                    <div className="mt-2.5 flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#070b15] px-2.5 py-2 font-mono text-[10px] text-cyan-200">
                      <span className="min-w-0 flex-1 truncate">{liveUrl}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl()}
                        className="flex shrink-0 items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[9px] font-bold text-slate-200 hover:text-amber-300"
                      >
                        {copiedUrl ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        {copiedUrl ? 'COPIED' : 'COPY URL'}
                      </button>
                    </div>

                    <a
                      href={pwabuilderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 py-2.5 font-['Chakra_Petch'] text-xs font-extrabold tracking-wider text-slate-950 transition hover:bg-amber-300"
                    >
                      <ExternalLink className="h-4 w-4" />
                      PACKAGE &amp; DOWNLOAD .APK
                    </a>
                    <p className="mt-1.5 text-[10px] text-slate-400">
                      In PWABuilder, select <strong>Package For Stores</strong> → <strong>Android</strong> → <strong>Download Package</strong> to receive your installable <code>.apk</code> and keystore.
                    </p>
                  </div>

                  {/* Option 2 & Option 3 Side by Side */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3.5">
                      <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-emerald-300">
                        2. INSTANT APP INSTALL (WEBAPK)
                      </div>
                      {isInstalled ? (
                        <div className="mt-2 rounded-md border border-emerald-400/40 bg-emerald-950/50 p-2.5 text-[11px] font-semibold text-emerald-200">
                          CHHATTISGARH FIRE is already installed in standalone fullscreen app mode on this device.
                        </div>
                      ) : isInstallable ? (
                        <>
                          <p className="mt-1 text-[11px] text-slate-300">
                            Your browser supports instant 1-tap WebAPK installation directly onto your home screen.
                          </p>
                          <button
                            type="button"
                            onClick={() => void install()}
                            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2 font-['Chakra_Petch'] text-xs font-extrabold tracking-wider text-slate-950 transition hover:bg-emerald-400"
                          >
                            <Download className="h-3.5 w-3.5" />
                            INSTALL APP NOW
                          </button>
                        </>
                      ) : isIOS ? (
                        <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] text-slate-300">
                          <li>Tap the <strong>Share</strong> icon in Safari.</li>
                          <li>Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
                        </ol>
                      ) : (
                        <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] text-slate-300">
                          <li>Open the URL above in <strong>Chrome on Android</strong>.</li>
                          <li>Tap menu (<strong>⋮</strong>) → <strong>Install app</strong>.</li>
                          <li>Android compiles and installs a fullscreen WebAPK icon.</li>
                        </ol>
                      )}
                    </div>

                    <div className="rounded-lg border border-cyan-500/35 bg-[#0c1425] p-3.5">
                      <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-cyan-300">
                        3. OFFLINE CAPACITOR APK BUILDER
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        For local compilation with Android Studio / JDK 17+, download the automated Capacitor Gradle build script (paired with <code>capacitor.config.json</code>):
                      </p>
                      <button
                        type="button"
                        onClick={handleDownloadBuildScript}
                        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-400/60 bg-cyan-500/15 py-2 text-[11px] font-bold tracking-wider text-cyan-200 transition hover:bg-cyan-500/25"
                      >
                        <FileCode2 className="h-3.5 w-3.5" />
                        DOWNLOAD build-cg-fire-apk.sh
                      </button>
                    </div>
                  </div>

                  {/* Option 4: Single-File Standalone HTML Export */}
                  <div className="rounded-lg border border-violet-500/40 bg-violet-500/10 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-violet-300">
                          4. SINGLE-FILE STANDALONE HTML EXPORT
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300">
                          Self-contained <code>cg-fire-standalone.html</code> with inlined CSS, JavaScript, Three.js engine, and icons for offline browser play or HTML-to-APK converters.
                        </p>
                      </div>
                      <a
                        href="/api/export/html"
                        download="cg-fire-standalone.html"
                        className="flex shrink-0 items-center gap-1.5 rounded-lg bg-violet-500 px-3.5 py-2 font-['Chakra_Petch'] text-[11px] font-extrabold tracking-wider text-white transition hover:bg-violet-400"
                      >
                        <Download className="h-3.5 w-3.5" />
                        DOWNLOAD .HTML
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: LIVE CONTROL & REWARDS */}
              {activeTab === 'control' && (
                <div className="space-y-4 text-xs">
                  {/* Global Broadcast Banner */}
                  <div className="rounded-lg border border-amber-500/40 bg-[#0d1527] p-3.5">
                    <div className="flex items-center gap-1.5 font-['Chakra_Petch'] text-xs font-bold tracking-wider text-amber-300">
                      <Megaphone className="h-3.5 w-3.5" />
                      LIVE LOBBY ANNOUNCEMENT BROADCAST
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Publish a live notice banner visible at the top of the lobby (max 160 characters).
                    </p>
                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={announcementDraft}
                        onChange={(e) => setAnnouncementDraft(e.target.value)}
                        maxLength={160}
                        placeholder="e.g. Weekend Tournament Live • Double Gold & XP Enabled!"
                        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#070b15] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={broadcastBusy}
                          onClick={() => void handlePublishAnnouncement(announcementDraft)}
                          className="rounded-lg bg-amber-400 px-3.5 py-2 font-['Chakra_Petch'] text-[11px] font-extrabold tracking-wider text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
                        >
                          PUBLISH
                        </button>
                        <button
                          type="button"
                          disabled={broadcastBusy}
                          onClick={() => void handlePublishAnnouncement('')}
                          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-[11px] font-bold text-slate-300 transition hover:border-rose-400 hover:text-rose-200 disabled:opacity-60"
                        >
                          CLEAR
                        </button>
                      </div>
                    </div>
                    {broadcastNotice && (
                      <div className="mt-2 text-[11px] font-semibold text-emerald-300">{broadcastNotice}</div>
                    )}
                  </div>

                  {/* Operator Economy Grants + Quick Tools */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-800 bg-[#0d1527] p-3.5">
                      <div className="flex items-center gap-1.5 font-['Chakra_Petch'] text-xs font-bold tracking-wider text-emerald-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        ADMIN RESOURCE GRANTS (CURRENT OPERATOR)
                      </div>
                      <div className="mt-2 flex items-center gap-2 rounded-md border border-slate-800 bg-[#070c17] px-2.5 py-2">
                        <ClanBadge clan={clan} compact showTag={false} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-['Chakra_Petch'] text-xs font-bold text-white">
                            {callsign} <span className="text-amber-300">LVL {level}</span>
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            ID: {playerId} • {gold} Gold • {diamonds} Diamonds
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onGrantResources({ gold: 5000 })}
                          className="flex flex-col items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/15 py-2 text-[10px] font-bold text-amber-200 transition hover:bg-amber-500/25"
                        >
                          <Coins className="h-3.5 w-3.5 text-amber-400" />
                          +5K GOLD
                        </button>
                        <button
                          type="button"
                          onClick={() => onGrantResources({ diamonds: 500 })}
                          className="flex flex-col items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/15 py-2 text-[10px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
                        >
                          <Gem className="h-3.5 w-3.5 text-cyan-400" />
                          +500 GEM
                        </button>
                        <button
                          type="button"
                          onClick={() => onGrantResources({ xp: 1000 })}
                          className="flex flex-col items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/15 py-2 text-[10px] font-bold text-emerald-200 transition hover:bg-emerald-500/25"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                          +1K XP
                        </button>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#0d1527] p-3.5">
                      <div className="flex items-center gap-1.5 font-['Chakra_Petch'] text-xs font-bold tracking-wider text-cyan-300">
                        <Activity className="h-3.5 w-3.5" />
                        DIAGNOSTICS &amp; HUD CONTROLS
                      </div>
                      <div className="mt-2.5 space-y-2">
                        <button
                          type="button"
                          onClick={onToggleDevMetrics}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-[11px] font-bold transition ${
                            devMetricsVisible
                              ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                              : 'border-slate-700 bg-[#080e1a] text-slate-200 hover:border-amber-400'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <Activity className="h-3.5 w-3.5" />
                            FPS &amp; Engine Profiler Overlay
                          </span>
                          <span className="font-mono text-[10px]">{devMetricsVisible ? 'ON' : 'OFF'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenHudEditor();
                          }}
                          className="flex w-full items-center justify-between rounded-lg border border-slate-700 bg-[#080e1a] px-3 py-2 text-[11px] font-bold text-slate-200 transition hover:border-amber-400 hover:text-amber-200"
                        >
                          <span className="flex items-center gap-1.5">
                            <Sliders className="h-3.5 w-3.5 text-amber-400" />
                            Open Custom Touch HUD Editor
                          </span>
                          <span className="font-mono text-[10px] text-amber-300">LAUNCH</span>
                        </button>

                        <div className="flex items-center justify-between rounded-md border border-slate-800 bg-[#070c17] px-3 py-2 text-[10px] text-slate-300">
                          <span className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-cyan-400" />
                            Synced Friends / Match Records
                          </span>
                          <span className="font-mono font-bold text-white tabular-nums">
                            {friends.length} / {matchHistory.length}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: SERVER & PLAYERS */}
              {activeTab === 'system' && (
                <div className="space-y-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-cyan-300">
                      LIVE SERVER RUNTIME &amp; TELEMETRY
                    </div>
                    <button
                      type="button"
                      disabled={overviewLoading}
                      onClick={() => adminToken && void fetchOverview(adminToken)}
                      className="flex items-center gap-1 rounded-md border border-slate-700 bg-[#0d1527] px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:border-cyan-400 hover:text-cyan-300"
                    >
                      <RefreshCw className={`h-3 w-3 ${overviewLoading ? 'animate-spin' : ''}`} />
                      REFRESH
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-800 bg-[#0c1426] p-3">
                      <div className="text-[9px] font-bold text-slate-400">SERVER UPTIME</div>
                      <div className="mt-1 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                        {overview ? formatUptime(overview.uptimeSec) : '—'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#0c1426] p-3">
                      <div className="text-[9px] font-bold text-slate-400">MEMORY (RSS)</div>
                      <div className="mt-1 font-mono text-sm font-bold text-amber-300 tabular-nums">
                        {overview ? `${overview.memoryMb} MB` : '—'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#0c1426] p-3">
                      <div className="text-[9px] font-bold text-slate-400">ACTIVE ADMIN SESSIONS</div>
                      <div className="mt-1 font-mono text-sm font-bold text-cyan-300 tabular-nums">
                        {overview ? overview.activeAdminSessions : '—'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#0c1426] p-3">
                      <div className="text-[9px] font-bold text-slate-400">CREDENTIAL MODE</div>
                      <div className="mt-1 font-mono text-xs font-bold text-white">
                        {overview?.authSource === 'env' ? 'ENV SECRETS' : 'CLAIMED HASH'}
                      </div>
                    </div>
                  </div>

                  {/* Database Summary (when Cloud SQL is connected) */}
                  <div className="rounded-lg border border-slate-800 bg-[#0c1426] p-3.5">
                    <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-amber-300">
                      REGISTERED OPERATORS &amp; MATCH DATABASE
                    </div>
                    {overview?.dbStats ? (
                      <>
                        <div className="mt-2.5 grid grid-cols-3 gap-2 text-center font-mono">
                          <div className="rounded border border-slate-800 bg-[#080d18] p-2">
                            <div className="text-[9px] text-slate-400">PLAYERS</div>
                            <div className="text-base font-bold text-white tabular-nums">
                              {overview.dbStats.totalUsers}
                            </div>
                          </div>
                          <div className="rounded border border-slate-800 bg-[#080d18] p-2">
                            <div className="text-[9px] text-slate-400">MATCHES</div>
                            <div className="text-base font-bold text-emerald-300 tabular-nums">
                              {overview.dbStats.totalMatches}
                            </div>
                          </div>
                          <div className="rounded border border-slate-800 bg-[#080d18] p-2">
                            <div className="text-[9px] text-slate-400">SAVED WORLDS</div>
                            <div className="text-base font-bold text-cyan-300 tabular-nums">
                              {overview.dbStats.totalWorlds}
                            </div>
                          </div>
                        </div>

                        {overview.dbStats.recentUsers.length > 0 && (
                          <div className="mt-3 overflow-x-auto">
                            <table className="w-full text-left font-mono text-[10px]">
                              <thead className="border-b border-slate-800 text-slate-400">
                                <tr>
                                  <th className="py-1.5 pr-2">CALLSIGN</th>
                                  <th className="py-1.5 pr-2">LVL</th>
                                  <th className="py-1.5 pr-2">GOLD</th>
                                  <th className="py-1.5 pr-2">GEMS</th>
                                  <th className="py-1.5">HERO</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                                {overview.dbStats.recentUsers.map((u) => (
                                  <tr key={u.id}>
                                    <td className="py-1.5 pr-2 font-bold text-white">{u.callsign}</td>
                                    <td className="py-1.5 pr-2 text-amber-300">{u.level}</td>
                                    <td className="py-1.5 pr-2">{u.gold}</td>
                                    <td className="py-1.5 pr-2 text-cyan-300">{u.diamonds}</td>
                                    <td className="py-1.5 uppercase text-slate-400">{u.selectedHero}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Cloud SQL telemetry is currently unavailable in this session; Firestore client sync and local match logs remain active.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
