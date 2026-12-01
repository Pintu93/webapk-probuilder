#!/usr/bin/env bash
set -euo pipefail

# CHHATTISGARH FIRE (CG FIRE) — Local Android APK Build Script
# Requirements: Node.js 18+, Java JDK 17+, and Android SDK (ANDROID_HOME set)

echo "[1/4] Installing dependencies & building production web bundle..."
npm install
npm run build

echo "[2/4] Installing Capacitor CLI & Android platform..."
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android

if [ ! -d "android" ]; then
  npx cap add android
fi

echo "[3/4] Syncing dist/ assets & PWA icons to Android project..."
npx cap sync android

echo "[4/4] Compiling debug APK with Gradle..."
cd android
./gradlew assembleDebug

APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
echo "Done! APK built at: android/${APK_PATH}"
