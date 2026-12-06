import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const OWNER_EMAIL = 'pranjaltiwari817@gmail.com';
const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const CACHE_DIR = path.join(ROOT_DIR, '.analytics-cache');
const LEDGER_PATH = path.join(CACHE_DIR, 'download-ledger.json');
const KEY_PATH = path.join(CACHE_DIR, 'hmac.key');

interface FirebaseAppletConfig {
  projectId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  const cfgPath = path.join(ROOT_DIR, 'firebase-applet-config.json');
  try {
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseAppletConfig;
    }
  } catch (err) {
    console.warn('Could not read firebase-applet-config.json:', err);
  }
  return {};
}

const firebaseCfg = loadFirebaseConfig();
const firebaseProjectId = firebaseCfg.projectId;
const hasValidProjectId =
  Boolean(firebaseProjectId) && firebaseProjectId !== 'remixed-project-id';

const adminApp = hasValidProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

function ensureCacheDir(): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true, mode: 0o700 });
  }
}

function resolveHmacSecret(): string {
  const envSecret = process.env.ANALYTICS_HMAC_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  ensureCacheDir();
  if (fs.existsSync(KEY_PATH)) {
    const existing = fs.readFileSync(KEY_PATH, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(KEY_PATH, generated, { encoding: 'utf8', mode: 0o600 });
  return generated;
}

const HMAC_SECRET = resolveHmacSecret();

export interface ServerDownloadRecord {
  downloadId: string;
  visitorHash: string;
  isUniqueDownload: boolean;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  platform: 'android' | 'web' | 'other';
  serverReceipt: string;
  dayKey: string;
  monthKey: string;
  createdAtIso: string;
}

interface DownloadLedgerState {
  uniqueVisitorHashes: string[];
  lastHitByVisitor: Record<string, number>;
  events: ServerDownloadRecord[];
  botRequestsBlocked: number;
  rateLimitedBlocked: number;
}

function loadLedger(): DownloadLedgerState {
  ensureCacheDir();
  try {
    if (fs.existsSync(LEDGER_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LEDGER_PATH, 'utf8')) as Partial<DownloadLedgerState>;
      return {
        uniqueVisitorHashes: Array.isArray(parsed.uniqueVisitorHashes)
          ? parsed.uniqueVisitorHashes
          : [],
        lastHitByVisitor:
          parsed.lastHitByVisitor && typeof parsed.lastHitByVisitor === 'object'
            ? parsed.lastHitByVisitor
            : {},
        events: Array.isArray(parsed.events) ? parsed.events : [],
        botRequestsBlocked: Number(parsed.botRequestsBlocked || 0),
        rateLimitedBlocked: Number(parsed.rateLimitedBlocked || 0),
      };
    }
  } catch {
    // Fallback to clean empty ledger
  }
  return {
    uniqueVisitorHashes: [],
    lastHitByVisitor: {},
    events: [],
    botRequestsBlocked: 0,
    rateLimitedBlocked: 0,
  };
}

const ledger = loadLedger();
const uniqueVisitorSet = new Set<string>(ledger.uniqueVisitorHashes);

function persistLedger(): void {
  try {
    ensureCacheDir();
    const payload: DownloadLedgerState = {
      uniqueVisitorHashes: Array.from(uniqueVisitorSet).slice(-25000),
      lastHitByVisitor: ledger.lastHitByVisitor,
      events: ledger.events.slice(-5000),
      botRequestsBlocked: ledger.botRequestsBlocked,
      rateLimitedBlocked: ledger.rateLimitedBlocked,
    };
    fs.writeFileSync(LEDGER_PATH, JSON.stringify(payload), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch (err) {
    console.warn('Failed to persist download ledger:', err);
  }
}

function sanitizeSourceSlug(raw: unknown, fallback = 'direct'): string {
  const val = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (!val) return fallback;
  if (val === 'ig' || val === 'insta' || val.includes('instagram')) return 'instagram';
  if (val === 'fb' || val.includes('facebook')) return 'facebook';
  if (val === 'yt' || val.includes('youtube')) return 'youtube';
  if (val === 'wa' || val.includes('whatsapp')) return 'whatsapp';
  return val;
}

function sanitizeMediumSlug(raw: unknown): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

function sanitizeCampaignSlug(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

function detectPlatform(uaRaw: string, requested?: unknown): 'android' | 'web' | 'other' {
  const explicit = String(requested || '').toLowerCase();
  if (explicit === 'android' || explicit === 'web' || explicit === 'other') {
    return explicit;
  }
  const ua = uaRaw.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('mozilla') || ua.includes('chrome') || ua.includes('safari')) return 'web';
  return 'other';
}

function isLikelyBot(req: Request): boolean {
  const ua = String(req.headers['user-agent'] || '').toLowerCase().trim();
  if (!ua || ua.length < 10) return true;
  const botPatterns = [
    'facebookexternalhit',
    'instagrambot',
    'whatsapp',
    'twitterbot',
    'googlebot',
    'bingbot',
    'yandexbot',
    'duckduckbot',
    'baiduspider',
    'slackbot',
    'discordbot',
    'telegrambot',
    'applebot',
    'curl/',
    'wget/',
    'python-requests',
    'go-http-client',
    'httpclient',
    'axios/',
    'node-fetch',
    'headlesschrome',
    'lighthouse',
    'crawler',
    'spider',
  ];
  if (botPatterns.some((pattern) => ua.includes(pattern))) {
    return true;
  }
  // Browser prefetch headers should never count as APK downloads
  const purpose = String(req.headers['purpose'] || req.headers['sec-purpose'] || '').toLowerCase();
  if (purpose.includes('prefetch') || purpose.includes('preview')) {
    return true;
  }
  return false;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function computeVisitorHash(req: Request, clientHint?: string): string {
  const ip = getClientIp(req);
  const ua = String(req.headers['user-agent'] || '').slice(0, 200);
  const material = `${ip}|${ua}|${String(clientHint || '').slice(0, 64)}`;
  return crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(material)
    .digest('hex')
    .slice(0, 32);
}

function signDownloadReceipt(params: {
  downloadId: string;
  visitorHash: string;
  isUniqueDownload: boolean;
  utmSource: string;
  dayKey: string;
}): string {
  const nonce = crypto.randomBytes(8).toString('hex');
  const ts = Date.now().toString();
  const sig = crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(
      `${params.downloadId}|${params.visitorHash}|${params.isUniqueDownload ? 1 : 0}|${params.utmSource}|${params.dayKey}|${nonce}|${ts}`
    )
    .digest('hex');
  return `${nonce}.${ts}.${sig}`;
}

function verifyDownloadReceiptSignature(params: {
  downloadId: string;
  visitorHash: string;
  isUniqueDownload: boolean;
  utmSource: string;
  dayKey: string;
  serverReceipt: string;
}): boolean {
  const parts = String(params.serverReceipt || '').split('.');
  if (parts.length !== 3) return false;
  const [nonce, ts, sig] = parts;
  if (!/^[a-f0-9]{16}$/.test(nonce) || !/^[0-9]{10,14}$/.test(ts) || !/^[a-f0-9]{64}$/.test(sig)) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(
      `${params.downloadId}|${params.visitorHash}|${params.isUniqueDownload ? 1 : 0}|${params.utmSource}|${params.dayKey}|${nonce}|${ts}`
    )
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

function inferSourceFromReferrer(req: Request, rawUtmSource: unknown): string {
  const explicit = sanitizeSourceSlug(rawUtmSource, '');
  if (explicit) return explicit;
  const ref = String(req.headers.referer || req.headers.referrer || '').toLowerCase();
  if (ref.includes('instagram.com') || ref.includes('l.instagram')) return 'instagram';
  if (ref.includes('facebook.com') || ref.includes('fb.com')) return 'facebook';
  if (ref.includes('youtube.com') || ref.includes('youtu.be')) return 'youtube';
  if (ref.includes('whatsapp.com') || ref.includes('wa.me')) return 'whatsapp';
  return 'direct';
}

function getConfiguredApkUrl(): string | null {
  const raw = process.env.APK_DOWNLOAD_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function findLocalApkFile(): string | null {
  const candidate = path.join(ROOT_DIR, 'public', 'downloads', 'ayodhya-gta.apk');
  return fs.existsSync(candidate) ? candidate : null;
}

function recordValidatedDownload(req: Request, bodyOverride?: Record<string, unknown>): {
  status: 'recorded' | 'cooldown_dedup' | 'rate_limited' | 'bot_blocked';
  record?: ServerDownloadRecord;
} {
  if (isLikelyBot(req)) {
    ledger.botRequestsBlocked += 1;
    persistLedger();
    return { status: 'bot_blocked' };
  }

  const clientHint = typeof bodyOverride?.anonPlayerId === 'string' ? bodyOverride.anonPlayerId : '';
  const visitorHash = computeVisitorHash(req, clientHint);
  const nowMs = Date.now();
  const prevHitMs = ledger.lastHitByVisitor[visitorHash] || 0;
  const elapsedMs = nowMs - prevHitMs;

  // Prevent accidental double-tap within 15 seconds from counting twice
  if (prevHitMs > 0 && elapsedMs < 15_000) {
    return { status: 'cooldown_dedup' };
  }

  // Enforce hourly burst cap per visitor hash (max 15 downloads per hour)
  const oneHourAgoIso = new Date(nowMs - 3_600_000).toISOString();
  const recentSameVisitor = ledger.events.filter(
    (ev) => ev.visitorHash === visitorHash && ev.createdAtIso >= oneHourAgoIso
  ).length;
  if (recentSameVisitor >= 15) {
    ledger.rateLimitedBlocked += 1;
    persistLedger();
    return { status: 'rate_limited' };
  }

  const nowDate = new Date(nowMs);
  const dayKey = nowDate.toISOString().slice(0, 10);
  const monthKey = dayKey.slice(0, 7);

  const rawSource = bodyOverride?.utmSource ?? req.query.utm_source;
  const rawMedium = bodyOverride?.utmMedium ?? req.query.utm_medium;
  const rawCampaign = bodyOverride?.utmCampaign ?? req.query.utm_campaign;
  const rawPlatform = bodyOverride?.platform ?? req.query.platform;

  const utmSource = inferSourceFromReferrer(req, rawSource);
  const utmMedium = sanitizeMediumSlug(rawMedium);
  const utmCampaign = sanitizeCampaignSlug(rawCampaign);
  const platform = detectPlatform(String(req.headers['user-agent'] || ''), rawPlatform);

  const isUniqueDownload = !uniqueVisitorSet.has(visitorHash);
  if (isUniqueDownload) {
    uniqueVisitorSet.add(visitorHash);
  }
  ledger.lastHitByVisitor[visitorHash] = nowMs;

  const downloadId = `dl_${nowMs.toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
  const serverReceipt = signDownloadReceipt({
    downloadId,
    visitorHash,
    isUniqueDownload,
    utmSource,
    dayKey,
    });

  const record: ServerDownloadRecord = {
    downloadId,
    visitorHash,
    isUniqueDownload,
    utmSource,
    utmMedium,
    utmCampaign,
    platform,
    serverReceipt,
    dayKey,
    monthKey,
    createdAtIso: nowDate.toISOString(),
  };

  ledger.events.push(record);
  persistLedger();
  return { status: 'recorded', record };
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface AuthedRequest extends Request {
  ownerEmail?: string;
}

async function requireVerifiedOwner(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!adminApp) {
    res.status(503).json({ error: 'Firebase project is not configured on the server.' });
    return;
  }
  const authHeader = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(match[1]);
    if (decoded.email !== OWNER_EMAIL || decoded.email_verified !== true) {
      res.status(403).json({ error: 'Access denied. Verified owner account required.' });
      return;
    }
    req.ownerEmail = decoded.email;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'ayodhya-gta-analytics' });
  });

  // Tracked APK download endpoint (used for direct Instagram / website / Android APK links)
  app.get('/api/download-apk', (req, res) => {
    const outcome = recordValidatedDownload(req);
    const configuredApkUrl = getConfiguredApkUrl();
    const localApk = findLocalApkFile();

    if (outcome.status === 'rate_limited') {
      res.status(429).json({
        error: 'Too many download attempts from this device. Please wait a few minutes.',
      });
      return;
    }

    if (req.query.format === 'json') {
      res.json({
        tracked: outcome.status === 'recorded',
        status: outcome.status,
        apkConfigured: Boolean(configuredApkUrl || localApk),
        record: outcome.record ?? null,
      });
      return;
    }

    if (configuredApkUrl) {
      res.redirect(302, configuredApkUrl);
      return;
    }

    if (localApk) {
      res.download(localApk, 'Ayodhya-GTA-Edition-Life-Simulator.apk');
      return;
    }

    // Graceful branded download landing page if APK file/URL hasn't been uploaded yet
    const playParams = new URLSearchParams();
    const src = inferSourceFromReferrer(req, req.query.utm_source);
    if (src) playParams.set('utm_source', src);
    const med = sanitizeMediumSlug(req.query.utm_medium);
    if (med) playParams.set('utm_medium', med);
    const camp = sanitizeCampaignSlug(req.query.utm_campaign);
    if (camp) playParams.set('utm_campaign', camp);
    const playUrl = `/${playParams.toString() ? `?${playParams.toString()}` : ''}`;

    res
      .status(200)
      .type('html')
      .send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Ayodhya GTA Edition — Android Download</title>
    <meta property="og:title" content="AYODHYA GTA EDITION LIFE SIMULATOR" />
    <meta property="og:description" content="Download or play Ayodhya GTA Edition Life Simulator across Ayodhya, Lucknow, Sultanpur, Amethi & Ambedkar Nagar." />
    <style>
      body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#090c12; color:#f1f5f9; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:20px; }
      .card { max-width:440px; width:100%; background:#111724; border:1px solid rgba(255,255,255,0.12); border-radius:20px; padding:28px; box-shadow:0 24px 60px rgba(0,0,0,0.65); }
      .tag { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; color:#fbbf24; margin-bottom:10px; }
      h1 { margin:0 0 10px; font-size:22px; line-height:1.2; }
      p { margin:0 0 18px; font-size:14px; color:#94a3b8; line-height:1.5; }
      .btn { display:block; text-align:center; background:#f59e0b; color:#090c12; font-weight:800; text-decoration:none; padding:14px 18px; border-radius:12px; font-size:15px; }
      .meta { margin-top:16px; font-size:12px; color:#64748b; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="tag">AYODHYA GTA EDITION</div>
      <h1>Android Download Portal</h1>
      <p>Your tracked download request was validated (${escapeHtml(outcome.status)}). Attach your signed APK via <code>APK_DOWNLOAD_URL</code> or play &amp; install the Android PWA directly right now.</p>
      <a class="btn" href="${escapeHtml(playUrl)}">Launch &amp; Install Game Now</a>
      <div class="meta">Source: ${escapeHtml(src)}${camp ? ` · Campaign: ${escapeHtml(camp)}` : ''}</div>
    </div>
  </body>
</html>`);
  });

  // Server-validated download receipt issuance for client-triggered downloads
  app.post('/api/download-apk/receipt', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const outcome = recordValidatedDownload(req, body);

    if (outcome.status === 'bot_blocked') {
      res.status(403).json({ error: 'Automated request rejected.' });
      return;
    }
    if (outcome.status === 'rate_limited') {
      res.status(429).json({ error: 'Rate limit exceeded. Try again shortly.' });
      return;
    }

    const configuredApkUrl = getConfiguredApkUrl();
    const localApk = findLocalApkFile();
    res.json({
      status: outcome.status,
      record: outcome.record ?? null,
      apkConfigured: Boolean(configuredApkUrl || localApk),
      downloadUrl: configuredApkUrl || (localApk ? '/downloads/ayodhya-gta.apk' : null),
    });
  });

  // Owner-only authoritative server download metrics
  app.get('/api/admin/stats', requireVerifiedOwner, (_req: AuthedRequest, res) => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const totalDownloads = ledger.events.length;
    const uniqueDownloads = ledger.events.filter((e) => e.isUniqueDownload).length;
    const repeatDownloads = totalDownloads - uniqueDownloads;
    const todayDownloads = ledger.events.filter((e) => e.dayKey === todayKey).length;
    const todayUniqueDownloads = ledger.events.filter(
      (e) => e.dayKey === todayKey && e.isUniqueDownload
    ).length;

    const dailyMap: Record<string, { total: number; unique: number }> = {};
    const monthlyMap: Record<string, { total: number; unique: number }> = {};
    const sourceMap: Record<string, { total: number; unique: number }> = {};

    for (const ev of ledger.events) {
      if (!dailyMap[ev.dayKey]) dailyMap[ev.dayKey] = { total: 0, unique: 0 };
      dailyMap[ev.dayKey].total += 1;
      if (ev.isUniqueDownload) dailyMap[ev.dayKey].unique += 1;

      if (!monthlyMap[ev.monthKey]) monthlyMap[ev.monthKey] = { total: 0, unique: 0 };
      monthlyMap[ev.monthKey].total += 1;
      if (ev.isUniqueDownload) monthlyMap[ev.monthKey].unique += 1;

      if (!sourceMap[ev.utmSource]) sourceMap[ev.utmSource] = { total: 0, unique: 0 };
      sourceMap[ev.utmSource].total += 1;
      if (ev.isUniqueDownload) sourceMap[ev.utmSource].unique += 1;
    }

    res.json({
      totalDownloads,
      uniqueDownloads,
      repeatDownloads,
      todayDownloads,
      todayUniqueDownloads,
      botRequestsBlocked: ledger.botRequestsBlocked,
      rateLimitedBlocked: ledger.rateLimitedBlocked,
      apkUrlConfigured: Boolean(getConfiguredApkUrl() || findLocalApkFile()),
      dailyMap,
      monthlyMap,
      sourceMap,
      recentDownloads: ledger.events.slice(-100).reverse(),
    });
  });

  // Owner-only HMAC verification of Firestore download_events receipts
  app.post('/api/admin/verify-downloads', requireVerifiedOwner, (req: AuthedRequest, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const verifiedIds: string[] = [];
    let unverifiedCount = 0;

    for (const item of items.slice(0, 500)) {
      if (!item || typeof item !== 'object') continue;
      const valid = verifyDownloadReceiptSignature({
        downloadId: String(item.downloadId || ''),
        visitorHash: String(item.visitorHash || ''),
        isUniqueDownload: Boolean(item.isUniqueDownload),
        utmSource: String(item.utmSource || ''),
        dayKey: String(item.dayKey || ''),
        serverReceipt: String(item.serverReceipt || ''),
      });
      if (valid) {
        verifiedIds.push(String(item.downloadId));
      } else {
        unverifiedCount += 1;
      }
    }

    res.json({ verifiedIds, unverifiedCount });
  });

  // Owner-only CSV export of server-verified download records
  app.get('/api/admin/export.csv', requireVerifiedOwner, (_req: AuthedRequest, res) => {
    const headers = [
      'downloadId',
      'createdAtIso',
      'dayKey',
      'monthKey',
      'isUniqueDownload',
      'utmSource',
      'utmMedium',
      'utmCampaign',
      'platform',
      'visitorHash',
    ];
    const rows = ledger.events.map((ev) =>
      [
        ev.downloadId,
        ev.createdAtIso,
        ev.dayKey,
        ev.monthKey,
        ev.isUniqueDownload ? 'unique' : 'repeat',
        ev.utmSource,
        ev.utmMedium,
        ev.utmCampaign,
        ev.platform,
        ev.visitorHash,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ayodhya-gta-downloads-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  });

  // Mount Vite middlewares in development, or serve static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ayodhya GTA server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
