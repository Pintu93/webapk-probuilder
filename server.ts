import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import { optionalAuth, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  getAdminDatabaseStats,
  getOrCreateUser,
  listMatchRecords,
  listNarrativeLogs,
  listProceduralWorlds,
  logNarrative,
  recordMatch,
  saveProceduralWorld,
  updateUserProfile,
} from './src/db/queries.ts';
import {
  animateImageToVideo,
  attachLiveVoiceSession,
  formatGeminiError,
  generateFastNarrativeDispatch,
  generateHighQualityImage,
  runHighThinkingArchitect,
} from './src/server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/ping', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, ts: Date.now() });
  });

  // =========================================================================
  // SERVER-SIDE ADMIN AUTHENTICATION & MANAGEMENT ROUTES
  // =========================================================================
  interface ClaimedAdminRecord {
    adminId: string;
    salt: string;
    hashHex: string;
  }

  interface AdminSession {
    adminId: string;
    expiresAt: number;
  }

  const ADMIN_SESSION_TTL_MS = 2 * 60 * 60 * 1000;
  const LOGIN_WINDOW_MS = 15 * 60 * 1000;
  const MAX_FAILED_LOGIN_ATTEMPTS = 10;

  let claimedAdmin: ClaimedAdminRecord | null = null;
  let liveAnnouncement: { message: string; updatedAt: number } = { message: '', updatedAt: 0 };
  const adminSessions = new Map<string, AdminSession>();
  const loginFailures = new Map<string, { attempts: number; resetAt: number }>();

  const getEnvAdminCredentials = () => {
    const id = (process.env.ADMIN_ID || '').trim();
    const password = (process.env.ADMIN_PASSWORD || '').trim();
    if (id && password) {
      return { adminId: id, password };
    }
    return null;
  };

  const timingSafeEqualText = (a: string, b: string): boolean => {
    const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
    const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
    return crypto.timingSafeEqual(digestA, digestB);
  };

  const hashAdminPassword = (password: string, saltHex: string): string => {
    return crypto.scryptSync(password, saltHex, 64).toString('hex');
  };

  const verifyScryptPassword = (password: string, saltHex: string, expectedHex: string): boolean => {
    const derived = crypto.scryptSync(password, saltHex, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  };

  const pruneExpiredAdminSessions = () => {
    const now = Date.now();
    for (const [token, session] of adminSessions.entries()) {
      if (session.expiresAt <= now) {
        adminSessions.delete(token);
      }
    }
  };

  const extractAdminToken = (req: Request): string | null => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return null;
    const token = header.slice('Bearer '.length).trim();
    return token.length > 0 ? token : null;
  };

  const getActiveAdminSession = (req: Request): AdminSession | null => {
    pruneExpiredAdminSessions();
    const token = extractAdminToken(req);
    if (!token) return null;
    const session = adminSessions.get(token);
    if (!session || session.expiresAt <= Date.now()) {
      adminSessions.delete(token);
      return null;
    }
    return session;
  };

  const createAdminSession = (adminId: string): string => {
    pruneExpiredAdminSessions();
    const token = crypto.randomBytes(32).toString('hex');
    adminSessions.set(token, {
      adminId,
      expiresAt: Date.now() + ADMIN_SESSION_TTL_MS,
    });
    return token;
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    const session = getActiveAdminSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    next();
  };

  const getClientIpKey = (req: Request): string => {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      return forwarded.split(',')[0].trim();
    }
    return req.socket.remoteAddress || 'unknown';
  };

  // Public read-only live announcement banner
  app.get('/api/announcement', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(liveAnnouncement);
  });

  app.get('/api/admin/status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const envCreds = getEnvAdminCredentials();
    const source = envCreds ? 'env' : claimedAdmin ? 'claimed' : 'none';
    const session = getActiveAdminSession(req);
    res.json({
      configured: source !== 'none',
      source,
      authenticated: Boolean(session),
      adminId: session?.adminId ?? null,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const envCreds = getEnvAdminCredentials();
    if (envCreds || claimedAdmin) {
      return res.status(409).json({
        error: 'Admin credentials are already configured. Sign in with your existing Admin ID and password.',
      });
    }

    const adminId = typeof req.body?.adminId === 'string' ? req.body.adminId.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (adminId.length < 3 || adminId.length > 40) {
      return res.status(400).json({ error: 'Admin ID must be between 3 and 40 characters.' });
    }
    if (password.length < 6 || password.length > 64) {
      return res.status(400).json({ error: 'Admin password must be between 6 and 64 characters.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = hashAdminPassword(password, salt);
    claimedAdmin = { adminId, salt, hashHex };

    const token = createAdminSession(adminId);
    res.status(201).json({ token, adminId, source: 'claimed' });
  });

  app.post('/api/admin/login', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const envCreds = getEnvAdminCredentials();
    if (!envCreds && !claimedAdmin) {
      return res.status(409).json({
        error: 'Admin account is not set up yet. Complete initial setup first.',
      });
    }

    const ipKey = getClientIpKey(req);
    const now = Date.now();
    const record = loginFailures.get(ipKey);
    if (record && record.resetAt > now && record.attempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
      const waitMin = Math.max(1, Math.ceil((record.resetAt - now) / 60000));
      return res.status(429).json({
        error: `Too many failed sign-in attempts. Try again in ${waitMin} minute(s).`,
      });
    }

    const adminId = typeof req.body?.adminId === 'string' ? req.body.adminId.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!adminId || !password || adminId.length > 64 || password.length > 128) {
      return res.status(400).json({ error: 'Enter both Admin ID and password.' });
    }

    let valid = false;
    let resolvedAdminId = adminId;
    let source: 'env' | 'claimed' = 'claimed';

    if (envCreds) {
      source = 'env';
      const idOk = timingSafeEqualText(adminId, envCreds.adminId);
      const pwOk = timingSafeEqualText(password, envCreds.password);
      valid = idOk && pwOk;
      resolvedAdminId = envCreds.adminId;
    } else if (claimedAdmin) {
      source = 'claimed';
      const idOk = timingSafeEqualText(adminId, claimedAdmin.adminId);
      const pwOk = verifyScryptPassword(password, claimedAdmin.salt, claimedAdmin.hashHex);
      valid = idOk && pwOk;
      resolvedAdminId = claimedAdmin.adminId;
    }

    if (!valid) {
      const current = record && record.resetAt > now ? record : { attempts: 0, resetAt: now + LOGIN_WINDOW_MS };
      current.attempts += 1;
      loginFailures.set(ipKey, current);
      return res.status(401).json({ error: 'Invalid Admin ID or password.' });
    }

    loginFailures.delete(ipKey);
    const token = createAdminSession(resolvedAdminId);
    res.json({ token, adminId: resolvedAdminId, source });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractAdminToken(req);
    if (token) {
      adminSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    pruneExpiredAdminSessions();
    const envCreds = getEnvAdminCredentials();
    const mem = process.memoryUsage();
    let dbStats: Awaited<ReturnType<typeof getAdminDatabaseStats>> | null = null;
    try {
      dbStats = await getAdminDatabaseStats();
    } catch {
      dbStats = null;
    }

    res.json({
      uptimeSec: Math.floor(process.uptime()),
      memoryMb: Math.round(mem.rss / (1024 * 1024)),
      nodeVersion: process.version,
      activeAdminSessions: adminSessions.size,
      authSource: envCreds ? 'env' : 'claimed',
      announcement: liveAnnouncement,
      apkPackage: {
        appId: 'com.cgfire.battleroyale',
        appName: 'CHHATTISGARH FIRE',
        shortName: 'CG FIRE',
        display: 'fullscreen',
        orientation: 'landscape',
      },
      dbStats,
    });
  });

  app.post('/api/admin/announcement', requireAdmin, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const raw = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const cleaned = raw.replace(/[\r\n\t]+/g, ' ').slice(0, 160);
    liveAnnouncement = {
      message: cleaned,
      updatedAt: cleaned ? Date.now() : 0,
    };
    res.json({ announcement: liveAnnouncement });
  });

  // =========================================================================
  // CLOUD SQL (POSTGRESQL) AUTHENTICATED ROUTES
  // =========================================================================
  app.post('/api/profile/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@player.local`;
      const callsign = typeof req.body?.callsign === 'string' ? req.body.callsign : undefined;
      const user = await getOrCreateUser(uid, email, callsign);
      const [worlds, matches, logs] = await Promise.all([
        listProceduralWorlds(user.id),
        listMatchRecords(user.id),
        listNarrativeLogs(user.id),
      ]);
      res.json({ user, worlds, matches, logs });
    } catch (error: unknown) {
      console.error('Profile sync failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Profile sync failed.' });
    }
  });

  app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@player.local`;
      await getOrCreateUser(uid, email);
      const updated = await updateUserProfile(uid, req.body ?? {});
      res.json({ user: updated });
    } catch (error: unknown) {
      console.error('Profile update failed:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Profile update failed.' });
    }
  });

  app.get('/api/worlds', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || `${req.user!.uid}@player.local`);
      const worlds = await listProceduralWorlds(user.id);
      res.json({ worlds });
    } catch (error: unknown) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load worlds.' });
    }
  });

  app.post('/api/worlds', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || `${req.user!.uid}@player.local`);
      const { seed, title, biome, roughness, structureDensity, loreSummary } = req.body ?? {};
      if (typeof seed !== 'string' || !seed.trim()) {
        return res.status(400).json({ error: 'World seed is required.' });
      }
      const world = await saveProceduralWorld(user.id, {
        seed: seed.trim(),
        title: typeof title === 'string' && title.trim() ? title.trim() : `Sector ${seed.trim()}`,
        biome: typeof biome === 'string' ? biome : 'canyon_gold',
        roughness: Number(roughness) || 1.0,
        structureDensity: Number(structureDensity) || 1.0,
        loreSummary: typeof loreSummary === 'string' ? loreSummary : '',
      });
      res.json({ world });
    } catch (error: unknown) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to save world.' });
    }
  });

  app.post('/api/matches', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = await getOrCreateUser(req.user!.uid, req.user!.email || `${req.user!.uid}@player.local`);
      const {
        worldSeed,
        mode,
        heroId,
        vehicleId,
        kills,
        victory,
        xpEarned,
        durationSec,
        narrativeSummary,
      } = req.body ?? {};

      const record = await recordMatch(user.id, {
        worldSeed: typeof worldSeed === 'string' ? worldSeed : 'CG-ALPHA-01',
        mode: typeof mode === 'string' ? mode : 'BR',
        heroId: typeof heroId === 'string' ? heroId : 'cyber_frost',
        vehicleId: typeof vehicleId === 'string' ? vehicleId : 'harvester',
        kills: Number(kills) || 0,
        victory: Boolean(victory),
        xpEarned: Number(xpEarned) || 0,
        durationSec: Number(durationSec) || 0,
        narrativeSummary: typeof narrativeSummary === 'string' ? narrativeSummary : '',
      });
      res.json({ match: record });
    } catch (error: unknown) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to record match.' });
    }
  });

  // =========================================================================
  // GEMINI AI NARRATIVE & MULTIMODAL ROUTES (SERVER-SIDE ONLY)
  // =========================================================================

  // 1. Low-Latency Narrative Director (gemini-3.1-flash-lite)
  app.post('/api/ai/narrative-dispatch', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const dispatch = await generateFastNarrativeDispatch({
        worldSeed: String(body.worldSeed || 'CG-ALPHA-01').slice(0, 64),
        biome: String(body.biome || 'canyon_gold').slice(0, 32),
        sector: String(body.sector || 'CANYON VALLEY').slice(0, 48),
        heroName: String(body.heroName || 'CYBER FROST').slice(0, 40),
        vehicleName: String(body.vehicleName || 'HARVESTER KING').slice(0, 48),
        eventType: String(body.eventType || 'SECTOR_ENTRY').slice(0, 48),
        kills: Number(body.kills) || 0,
        hp: Number(body.hp) || 200,
        aliveCount: Number(body.aliveCount) || 16,
        playerPrompt: typeof body.playerPrompt === 'string' ? body.playerPrompt.slice(0, 400) : undefined,
      });

      if (req.user) {
        try {
          const user = await getOrCreateUser(req.user.uid, req.user.email || `${req.user.uid}@player.local`);
          await logNarrative(user.id, {
            worldSeed: String(body.worldSeed || 'CG-ALPHA-01'),
            modelUsed: 'gemini-3.1-flash-lite',
            category: 'dispatch',
            prompt: String(body.playerPrompt || body.eventType || 'SECTOR_ENTRY'),
            responseText: `${dispatch.headline}: ${dispatch.transmission}`,
          });
        } catch (dbErr) {
          console.error('Non-blocking narrative log error:', dbErr);
        }
      }

      res.json({ dispatch, model: 'gemini-3.1-flash-lite' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. High-Thinking Campaign Strategist & Procedural World Architect (gemini-4-carbon, ThinkingLevel.HIGH)
  app.post('/api/ai/strategic-architect', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      if (!query) {
        return res.status(400).json({ error: 'Please provide a strategic or world-building prompt.' });
      }

      const result = await runHighThinkingArchitect({
        query: query.slice(0, 1200),
        currentSeed: String(body.currentSeed || 'CG-ALPHA-01').slice(0, 64),
        currentBiome: String(body.currentBiome || 'canyon_gold').slice(0, 32),
        heroName: String(body.heroName || 'CYBER FROST').slice(0, 40),
        vehicleName: String(body.vehicleName || 'HARVESTER KING').slice(0, 48),
      });

      if (req.user) {
        try {
          const user = await getOrCreateUser(req.user.uid, req.user.email || `${req.user.uid}@player.local`);
          await logNarrative(user.id, {
            worldSeed: result.worldBlueprint?.seed || String(body.currentSeed || 'CG-ALPHA-01'),
            modelUsed: 'gemini-4-carbon',
            category: 'strategy',
            prompt: query,
            responseText: `${result.title}\n${result.strategicBrief}`,
          });
        } catch (dbErr) {
          console.error('Non-blocking strategy log error:', dbErr);
        }
      }

      res.json({ result, model: 'gemini-4-carbon', thinkingLevel: 'HIGH' });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. High-Quality Image Studio (gemini-3-pro-image-preview with 1K / 2K / 4K)
  app.post('/api/ai/generate-image', async (req, res) => {
    try {
      const body = req.body ?? {};
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (!prompt) {
        return res.status(400).json({ error: 'Image prompt is required.' });
      }
      const allowedSizes = ['1K', '2K', '4K'] as const;
      const imageSize = allowedSizes.includes(body.imageSize) ? body.imageSize : '1K';
      const allowedRatios = ['1:1', '16:9', '9:16', '4:3', '3:4'] as const;
      const aspectRatio = allowedRatios.includes(body.aspectRatio) ? body.aspectRatio : '16:9';

      const result = await generateHighQualityImage({
        prompt: prompt.slice(0, 1000),
        imageSize,
        aspectRatio,
      });

      res.json({ ...result, model: 'gemini-3-pro-image-preview', imageSize, aspectRatio });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Photo-to-Video Animator (gemini-omni-1.2-flash via Interactions API, 16:9 or 9:16)
  app.post('/api/ai/animate-video', async (req, res) => {
    try {
      const body = req.body ?? {};
      const base64Image = typeof body.base64Image === 'string' ? body.base64Image.trim() : '';
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : 'image/png';
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const aspectRatio = body.aspectRatio === '9:16' ? '9:16' : '16:9';

      if (!base64Image) {
        return res.status(400).json({ error: 'Please upload an image before generating a video.' });
      }
      if (!prompt) {
        return res.status(400).json({ error: 'Please provide a motion prompt describing the animation.' });
      }

      const result = await animateImageToVideo({
        base64Image,
        mimeType,
        prompt: prompt.slice(0, 800),
        aspectRatio,
      });

      res.json({ ...result, model: 'gemini-omni-1.2-flash', aspectRatio });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // =========================================================================
  // SERVER-SIDE 10-SECOND DEATH REPLAY (ATTACKER POV KILLCAM)
  // =========================================================================
  interface StoredKillcamFrame {
    t: number;
    px: number;
    py: number;
    pz: number;
    pyaw: number;
    ppitch: number;
    pHp: number;
    pCrouch: boolean;
    pInVehicle: boolean;
    ax: number;
    ay: number;
    az: number;
    ayaw: number;
    aHp: number;
    aCrouch: boolean;
    fired: boolean;
    hitPlayer: boolean;
  }

  interface StoredDeathReplay {
    replayId: string;
    ownerKey: string;
    recordedAt: number;
    worldSeed: string;
    mapId: string;
    biome: string;
    mode: string;
    sector: string;
    cause: string;
    isHeadshot: boolean;
    playerCallsign: string;
    playerHeroId: string;
    playerWeaponName: string;
    attackerId: number | null;
    attackerName: string;
    attackerHeroId: string;
    attackerWeaponName: string;
    durationSec: number;
    frames: StoredKillcamFrame[];
  }

  const MAX_STORED_REPLAYS = 80;
  const deathReplayStore = new Map<string, StoredDeathReplay>();

  const clampNum = (v: unknown, min: number, max: number, fallback = 0): number => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };

  const sanitizeLabel = (v: unknown, fallback: string, maxLen = 48): string => {
    if (typeof v !== 'string') return fallback;
    const cleaned = v.replace(/[^\w .\-:/#]/g, '').trim();
    return (cleaned || fallback).slice(0, maxLen);
  };

  app.post('/api/replay/death', optionalAuth, (req: AuthRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body ?? {};
    const rawFrames = Array.isArray(body.frames) ? body.frames : [];
    if (rawFrames.length === 0) {
      return res.status(400).json({ error: 'Death replay requires at least one captured frame.' });
    }
    if (rawFrames.length > 160) {
      return res.status(400).json({ error: 'Death replay frame count exceeds 10-second limit.' });
    }

    const frames: StoredKillcamFrame[] = [];
    for (let i = 0; i < rawFrames.length; i++) {
      const f = rawFrames[i] ?? {};
      frames.push({
        t: Number(clampNum(f.t, 0, 12, i * 0.1).toFixed(3)),
        px: Number(clampNum(f.px, -1200, 1200, 0).toFixed(3)),
        py: Number(clampNum(f.py, -30, 350, 0).toFixed(3)),
        pz: Number(clampNum(f.pz, -1200, 1200, 0).toFixed(3)),
        pyaw: Number(clampNum(f.pyaw, -100, 100, 0).toFixed(4)),
        ppitch: Number(clampNum(f.ppitch, -2, 2, 0).toFixed(4)),
        pHp: Number(clampNum(f.pHp, 0, 250, 0).toFixed(1)),
        pCrouch: Boolean(f.pCrouch),
        pInVehicle: Boolean(f.pInVehicle),
        ax: Number(clampNum(f.ax, -1200, 1200, 0).toFixed(3)),
        ay: Number(clampNum(f.ay, -30, 350, 0).toFixed(3)),
        az: Number(clampNum(f.az, -1200, 1200, 0).toFixed(3)),
        ayaw: Number(clampNum(f.ayaw, -100, 100, 0).toFixed(4)),
        aHp: Number(clampNum(f.aHp, 0, 300, 100).toFixed(1)),
        aCrouch: Boolean(f.aCrouch),
        fired: Boolean(f.fired),
        hitPlayer: Boolean(f.hitPlayer),
      });
    }

    const replayId = crypto.randomUUID();
    const sessionHeader = sanitizeLabel(req.headers['x-session-id'], 'guest', 64);
    const ownerKey = req.user?.uid || `guest:${sessionHeader}`;
    const durationSec = Number(
      clampNum(body.durationSec, 0.2, 10.5, frames[frames.length - 1]?.t || 10).toFixed(2)
    );

    const allowedCauses = new Set(['bullet', 'headshot', 'explosion', 'vehicle', 'zone']);
    const rawCause = typeof body.cause === 'string' ? body.cause : 'bullet';

    const clip: StoredDeathReplay = {
      replayId,
      ownerKey,
      recordedAt: Date.now(),
      worldSeed: sanitizeLabel(body.worldSeed, 'CLOCK-74', 64),
      mapId: sanitizeLabel(body.mapId, 'clock_tower', 32),
      biome: sanitizeLabel(body.biome, 'canyon_gold', 32),
      mode: sanitizeLabel(body.mode, 'BR', 24),
      sector: sanitizeLabel(body.sector, 'CLOCK TOWER', 48),
      cause: allowedCauses.has(rawCause) ? rawCause : 'bullet',
      isHeadshot: Boolean(body.isHeadshot),
      playerCallsign: sanitizeLabel(body.playerCallsign, 'COMMANDER', 32),
      playerHeroId: sanitizeLabel(body.playerHeroId, 'cyber_frost', 32),
      playerWeaponName: sanitizeLabel(body.playerWeaponName, 'AK-47 DRAGON', 48),
      attackerId: Number.isFinite(Number(body.attackerId)) ? Math.round(Number(body.attackerId)) : null,
      attackerName: sanitizeLabel(body.attackerName, 'HOSTILE SNIPER', 40),
      attackerHeroId: sanitizeLabel(body.attackerHeroId, 'vanguard_recon', 32),
      attackerWeaponName: sanitizeLabel(body.attackerWeaponName, 'AK-47 DRAGON', 48),
      durationSec,
      frames,
    };

    if (deathReplayStore.size >= MAX_STORED_REPLAYS) {
      const oldestKey = deathReplayStore.keys().next().value;
      if (oldestKey) deathReplayStore.delete(oldestKey);
    }
    deathReplayStore.set(replayId, clip);

    return res.status(201).json({
      replayId: clip.replayId,
      recordedAt: clip.recordedAt,
      durationSec: clip.durationSec,
      frameCount: clip.frames.length,
    });
  });

  app.get('/api/replay/death/:replayId', optionalAuth, (req: AuthRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const replayId = String(req.params.replayId || '').trim();
    if (!/^[a-f0-9-]{8,64}$/i.test(replayId)) {
      return res.status(400).json({ error: 'Invalid replay ID format.' });
    }
    const clip = deathReplayStore.get(replayId);
    if (!clip) {
      return res.status(404).json({ error: 'Death replay clip not found or expired.' });
    }
    const sessionHeader = sanitizeLabel(req.headers['x-session-id'], 'guest', 64);
    const requesterKey = req.user?.uid || `guest:${sessionHeader}`;
    if (clip.ownerKey !== requesterKey && !req.user?.uid) {
      // Allow same browser session or authenticated user; block arbitrary cross-session reads
      return res.status(403).json({ error: 'Replay clip belongs to another session.' });
    }
    const { ownerKey: _omitted, ...publicClip } = clip;
    return res.json({ clip: publicClip });
  });

  // =========================================================================
  // ANTI-CHEAT HEARTBEAT & INTEGRITY VERIFICATION
  // =========================================================================
  type AntiCheatStatus = 'VERIFIED' | 'WARNING' | 'FLAGGED';

  interface AntiCheatSessionRecord {
    sessionId: string;
    ownerKey: string;
    lastSeq: number;
    challenge: string;
    startedAtMs: number;
    lastServerTs: number;
    lastPerfNow: number;
    anomalyScore: number;
    status: AntiCheatStatus;
    flags: string[];
  }

  const MAX_ANTICHEAT_SESSIONS = 500;
  const antiCheatSessions = new Map<string, AntiCheatSessionRecord>();

  const pruneAntiCheatSessions = (now: number) => {
    for (const [id, rec] of antiCheatSessions.entries()) {
      if (now - rec.lastServerTs > 30 * 60 * 1000) {
        antiCheatSessions.delete(id);
      }
    }
    while (antiCheatSessions.size >= MAX_ANTICHEAT_SESSIONS) {
      const oldest = antiCheatSessions.keys().next().value;
      if (!oldest) break;
      antiCheatSessions.delete(oldest);
    }
  };

  app.post('/api/anticheat/heartbeat', optionalAuth, (req: AuthRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    pruneAntiCheatSessions(now);

    const body = req.body ?? {};
    const sessionId = sanitizeLabel(body.sessionId, '', 64);
    if (!sessionId || !/^[a-zA-Z0-9_-]{8,64}$/.test(sessionId)) {
      return res.status(400).json({ error: 'Invalid anti-cheat sessionId.' });
    }

    const seq = Math.round(clampNum(body.seq, 0, 1_000_000, -1));
    if (seq < 1) {
      return res.status(400).json({ error: 'Invalid heartbeat sequence number.' });
    }

    const perfNow = clampNum(body.perfNow, 0, 1e12, -1);
    if (perfNow < 0) {
      return res.status(400).json({ error: 'Invalid client timing sample.' });
    }

    const challengeInput = typeof body.challenge === 'string' ? body.challenge.trim().slice(0, 64) : '';
    const digest = typeof body.digest === 'string' ? body.digest.trim().slice(0, 128) : '';
    if (!digest) {
      return res.status(400).json({ error: 'Missing integrity digest.' });
    }

    const rawClientFlags = Array.isArray(body.clientFlags) ? body.clientFlags : [];
    const clientFlags: string[] = [];
    for (let i = 0; i < Math.min(8, rawClientFlags.length); i++) {
      const cleaned = sanitizeLabel(rawClientFlags[i], '', 40);
      if (cleaned) clientFlags.push(cleaned);
    }

    const stats = body.stats && typeof body.stats === 'object' ? body.stats : {};
    const hp = clampNum(stats.hp, 0, 5000, 100);
    const maxHp = clampNum(stats.maxHp, 1, 5000, 100);
    const armorHp = clampNum(stats.armorHp, 0, 5000, 0);
    const maxArmorHp = clampNum(stats.maxArmorHp, 0, 5000, 150);
    const ammo = clampNum(stats.ammo, 0, 9999, 0);
    const magSize = clampNum(stats.magSize, 1, 999, 100);
    const speedKmh = clampNum(stats.speedKmh, 0, 5000, 0);

    const ownerKey = req.user?.uid || `guest:${sanitizeLabel(req.headers['x-session-id'], sessionId, 64)}`;
    let rec = antiCheatSessions.get(sessionId);
    const flags = new Set<string>(clientFlags);

    if (!rec) {
      rec = {
        sessionId,
        ownerKey,
        lastSeq: 0,
        challenge: '',
        startedAtMs: now,
        lastServerTs: now,
        lastPerfNow: perfNow,
        anomalyScore: 0,
        status: 'VERIFIED',
        flags: [],
      };
      antiCheatSessions.set(sessionId, rec);
    } else {
      if (seq <= rec.lastSeq) {
        flags.add('SEQ_REPLAY_OR_OUT_OF_ORDER');
        rec.anomalyScore += 2;
      }
      if (rec.challenge && challengeInput && challengeInput !== rec.challenge) {
        flags.add('CHALLENGE_MISMATCH');
        rec.anomalyScore += 2;
      }

      const serverElapsedMs = now - rec.lastServerTs;
      const clientElapsedMs = perfNow - rec.lastPerfNow;
      if (serverElapsedMs >= 4000 && clientElapsedMs > 1000) {
        const ratio = clientElapsedMs / serverElapsedMs;
        if (ratio > 1.48) {
          flags.add('SERVER_CLOCK_SPEEDHACK');
          rec.anomalyScore += 2;
        } else if (ratio < 0.45 && !Boolean(body.tabHidden)) {
          flags.add('CLOCK_FREEZE_TAMPER');
          rec.anomalyScore += 1;
        }
      }
      rec.lastServerTs = now;
      rec.lastPerfNow = perfNow;
    }

    // Server-authoritative stat boundary verification
    if (hp > maxHp + 1 || maxHp > 220) {
      flags.add('HP_CAP_EXCEEDED');
      rec.anomalyScore += 2;
    }
    if (armorHp > maxArmorHp + 1 || maxArmorHp > 180) {
      flags.add('ARMOR_CAP_EXCEEDED');
      rec.anomalyScore += 2;
    }
    if (ammo > magSize + 1) {
      flags.add('AMMO_CAP_EXCEEDED');
      rec.anomalyScore += 2;
    }
    if (speedKmh > 380) {
      flags.add('VELOCITY_ENVELOPE_EXCEEDED');
      rec.anomalyScore += 2;
    }
    if (clientFlags.length > 0) {
      rec.anomalyScore += clientFlags.length;
    }

    // Decay small transient jitter warnings if heartbeat is clean
    if (flags.size === 0 && rec.anomalyScore > 0) {
      rec.anomalyScore = Math.max(0, rec.anomalyScore - 0.5);
    }

    rec.lastSeq = Math.max(rec.lastSeq, seq);
    rec.challenge = crypto.randomBytes(16).toString('hex');
    rec.flags = Array.from(flags).slice(0, 10);
    rec.status = rec.anomalyScore >= 3 ? 'FLAGGED' : rec.anomalyScore >= 1 ? 'WARNING' : 'VERIFIED';

    return res.json({
      ok: true,
      sessionId: rec.sessionId,
      seq: rec.lastSeq,
      status: rec.status,
      challenge: rec.challenge,
      serverTs: now,
      flags: rec.flags,
    });
  });

  app.get('/api/anticheat/status', optionalAuth, (req: AuthRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionId = sanitizeLabel(req.query.sessionId, '', 64);
    if (!sessionId) {
      return res.json({ activeSessions: antiCheatSessions.size });
    }
    const rec = antiCheatSessions.get(sessionId);
    if (!rec) {
      return res.status(404).json({ error: 'Anti-cheat session not found.' });
    }
    return res.json({
      sessionId: rec.sessionId,
      seq: rec.lastSeq,
      status: rec.status,
      flags: rec.flags,
      serverTs: rec.lastServerTs,
    });
  });

  // =========================================================================
  // STANDALONE SINGLE-FILE HTML EXPORT ROUTE
  // =========================================================================
  const standaloneHtmlPath = path.resolve(__dirname, 'cg-fire-standalone.html');

  app.get('/api/export/html', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!fs.existsSync(standaloneHtmlPath)) {
      return res.status(404).json({ error: 'Standalone HTML bundle not built yet. Run npm run build:html.' });
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cg-fire-standalone.html"');
    return res.sendFile(standaloneHtmlPath);
  });

  app.get('/cg-fire-standalone.html', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!fs.existsSync(standaloneHtmlPath)) {
      return res.status(404).send('Standalone HTML bundle not built yet.');
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.sendFile(standaloneHtmlPath);
  });

  // =========================================================================
  // VITE MIDDLEWARE (DEV) OR STATIC BUNDLE (PROD)
  // =========================================================================
  const server = http.createServer(app);

  // WebSocket Server for Gemini Live API (gemini-3.8-live) on /ws/live
  const wss = new WebSocketServer({ noServer: true });

  const hmrDisabled = true;

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (reqUrl.pathname === '/ws/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        const context = {
          callsign: (reqUrl.searchParams.get('callsign') || 'CG_COMMANDER').slice(0, 32),
          hero: (reqUrl.searchParams.get('hero') || 'CYBER FROST').slice(0, 40),
          vehicle: (reqUrl.searchParams.get('vehicle') || 'HARVESTER KING').slice(0, 48),
          worldSeed: (reqUrl.searchParams.get('seed') || 'CG-ALPHA-01').slice(0, 64),
          sector: (reqUrl.searchParams.get('sector') || 'CANYON VALLEY').slice(0, 48),
        };
        attachLiveVoiceSession(ws, context).catch((err) => {
          const formatted = formatGeminiError(err);
          if (ws.readyState === ws.OPEN) {
            ws.send(JSON.stringify({ type: 'error', message: formatted.message }));
            ws.close();
          }
        });
      });
    } else if (isProd || hmrDisabled) {
      socket.destroy();
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CHHATTISGARH FIRE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
