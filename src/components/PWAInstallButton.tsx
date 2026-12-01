import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, FileCode2, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  compact?: boolean;
}

const FALLBACK_PUBLISHED_URL = 'https://ais-pre-l6yvdjub4jfkggywe46qjl-966151731583.asia-southeast1.run.app';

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

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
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

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
    } else {
      setShowGuide(true);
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
    <>
      <button
        type="button"
        onClick={() => void handlePrimaryClick()}
        className={`flex items-center gap-1 rounded border border-emerald-400/60 bg-emerald-500/20 font-bold tracking-wider text-emerald-200 transition hover:bg-emerald-500/30 ${
          compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
        }`}
        title="Install App or Download Android APK"
      >
        <Download className="h-3 w-3 shrink-0" />
        <span>{isInstallable && !isInstalled ? 'INSTALL' : 'APK'}</span>
      </button>

      {showGuide && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#060a14]/88 p-3 sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-emerald-400/45 bg-[#0b1222] p-4 text-left text-slate-100 shadow-2xl sm:p-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2 font-['Chakra_Petch'] text-sm font-bold tracking-wider text-emerald-300 sm:text-base">
                <Smartphone className="h-4 w-4" />
                ANDROID APK &amp; APP INSTALL
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close APK dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-3 text-xs">
              {/* Option 1: Direct Cloud APK Generator via PWABuilder */}
              <div className="rounded-lg border border-amber-400/45 bg-amber-500/10 p-3">
                <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-amber-300">
                  1. CONVERT &amp; DOWNLOAD .APK (NO ANDROID STUDIO NEEDED)
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  CHHATTISGARH FIRE is PWA-verified with fullscreen landscape manifest, service worker, and 512px icons. Package it into a signed Android <strong className="text-white">.apk</strong> using PWABuilder:
                </p>

                <div className="mt-2 flex items-center gap-1.5 rounded border border-slate-700 bg-[#070b15] px-2 py-1.5 font-mono text-[10px] text-cyan-200">
                  <span className="min-w-0 flex-1 truncate">{liveUrl}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="flex shrink-0 items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold text-slate-200 hover:text-amber-300"
                  >
                    {copiedUrl ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedUrl ? 'COPIED' : 'COPY'}
                  </button>
                </div>

                <a
                  href={pwabuilderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 py-2 font-['Chakra_Petch'] text-xs font-extrabold tracking-wider text-slate-950 transition hover:bg-amber-300"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  PACKAGE &amp; DOWNLOAD .APK
                </a>
                <p className="mt-1.5 text-[10px] text-slate-400">
                  On PWABuilder, click <strong>Package For Stores</strong> → <strong>Android</strong> → <strong>Download Package</strong> to get your installable <code>.apk</code>.
                </p>
              </div>

              {/* Option 2: Direct Browser Install (WebAPK / iOS) */}
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3">
                <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-emerald-300">
                  2. INSTANT PHONE INSTALL (WEBAPK)
                </div>
                {isInstallable && !isInstalled ? (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 py-2 text-xs font-bold tracking-wider text-slate-950 hover:bg-emerald-400"
                  >
                    <Download className="h-3.5 w-3.5" />
                    INSTALL DIRECTLY NOW
                  </button>
                ) : isIOS ? (
                  <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[11px] text-slate-300">
                    <li>Tap <strong>Share</strong> in Safari&apos;s toolbar.</li>
                    <li>Select <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
                  </ol>
                ) : (
                  <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[11px] text-slate-300">
                    <li>Open this URL in <strong>Chrome on Android</strong>.</li>
                    <li>Tap menu (<strong>⋮</strong>) → <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li>
                    <li>Android automatically installs a native WebAPK onto your launcher.</li>
                  </ol>
                )}
              </div>

              {/* Option 3: Local Capacitor APK Build Script */}
              <div className="rounded-lg border border-slate-700/80 bg-[#080e1a] p-3">
                <div className="font-['Chakra_Petch'] text-xs font-bold tracking-wider text-cyan-300">
                  3. OFFLINE CAPACITOR APK BUILD SCRIPT
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Building locally with Android Studio / JDK 17+? Download the Capacitor APK script (paired with <code>capacitor.config.json</code> in the repo):
                </p>
                <button
                  type="button"
                  onClick={handleDownloadBuildScript}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/15 py-1.5 text-[11px] font-bold tracking-wider text-cyan-200 hover:bg-cyan-500/25"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  DOWNLOAD build-cg-fire-apk.sh
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
