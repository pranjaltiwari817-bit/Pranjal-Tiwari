import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';

const ANON_PLAYER_KEY = 'ayodhya_gta_anon_pid_v1';
const VISIT_COUNT_KEY = 'ayodhya_gta_visit_count_v1';
const SESSION_ID_KEY = 'ayodhya_gta_session_id_v1';
const SESSION_SENT_KEY = 'ayodhya_gta_session_sent_v1';
const SESSION_UTM_KEY = 'ayodhya_gta_session_utm_v1';

export interface UtmAttribution {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  referrerHost: string;
}

function generateCompactId(prefix: string): string {
  const bytes = new Uint8Array(10);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

export function sanitizeUtmSource(raw: string | null | undefined, fallback = 'direct'): string {
  const clean = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (!clean) return fallback;
  if (clean === 'ig' || clean === 'insta' || clean.includes('instagram')) return 'instagram';
  if (clean === 'fb' || clean.includes('facebook')) return 'facebook';
  if (clean === 'yt' || clean.includes('youtube')) return 'youtube';
  if (clean === 'wa' || clean.includes('whatsapp')) return 'whatsapp';
  return clean;
}

export function sanitizeUtmMedium(raw: string | null | undefined): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

export function sanitizeUtmCampaign(raw: string | null | undefined): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

function getDeviceType(): 'android' | 'ios' | 'desktop' | 'other' {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/windows|macintosh|linux|cros/.test(ua)) return 'desktop';
  return 'other';
}

function parseReferrerHost(): string {
  try {
    if (!document.referrer) return '';
    const refUrl = new URL(document.referrer);
    if (refUrl.hostname === window.location.hostname) return '';
    return refUrl.hostname.toLowerCase().slice(0, 80);
  } catch {
    return '';
  }
}

export function getOrCaptureUtmAttribution(): UtmAttribution {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramSource = params.get('utm_source') || params.get('source') || params.get('ref');
    const paramMedium = params.get('utm_medium');
    const paramCampaign = params.get('utm_campaign');
    const refHost = parseReferrerHost();

    if (paramSource || paramMedium || paramCampaign) {
      const captured: UtmAttribution = {
        utmSource: sanitizeUtmSource(paramSource, inferSourceFromHost(refHost)),
        utmMedium: sanitizeUtmMedium(paramMedium),
        utmCampaign: sanitizeUtmCampaign(paramCampaign),
        referrerHost: refHost,
      };
      window.sessionStorage.setItem(SESSION_UTM_KEY, JSON.stringify(captured));
      return captured;
    }

    const stored = window.sessionStorage.getItem(SESSION_UTM_KEY);
    if (stored) {
      return JSON.parse(stored) as UtmAttribution;
    }

    const fallback: UtmAttribution = {
      utmSource: inferSourceFromHost(refHost),
      utmMedium: refHost ? 'referral' : '',
      utmCampaign: '',
      referrerHost: refHost,
    };
    window.sessionStorage.setItem(SESSION_UTM_KEY, JSON.stringify(fallback));
    return fallback;
  } catch {
    return {
      utmSource: 'direct',
      utmMedium: '',
      utmCampaign: '',
      referrerHost: '',
    };
  }
}

function inferSourceFromHost(host: string): string {
  if (!host) return 'direct';
  if (host.includes('instagram')) return 'instagram';
  if (host.includes('facebook') || host === 'fb.com') return 'facebook';
  if (host.includes('youtube') || host === 'youtu.be') return 'youtube';
  if (host.includes('whatsapp') || host === 'wa.me') return 'whatsapp';
  if (host.includes('google.')) return 'google';
  return sanitizeUtmSource(host, 'referral');
}

export function getAnonymousPlayerIdentity(): {
  anonPlayerId: string;
  sessionId: string;
  visitNumber: number;
  isReturning: boolean;
} {
  let anonPlayerId = '';
  let visitNumber = 1;
  let isReturning = false;
  let sessionId = '';

  try {
    const existingPid = window.localStorage.getItem(ANON_PLAYER_KEY);
    const existingSession = window.sessionStorage.getItem(SESSION_ID_KEY);
    const prevCountRaw = window.localStorage.getItem(VISIT_COUNT_KEY);
    const prevCount = prevCountRaw ? Math.max(0, parseInt(prevCountRaw, 10) || 0) : 0;

    if (existingPid && /^[a-zA-Z0-9_-]{8,64}$/.test(existingPid)) {
      anonPlayerId = existingPid;
    } else {
      anonPlayerId = generateCompactId('p');
      window.localStorage.setItem(ANON_PLAYER_KEY, anonPlayerId);
    }

    if (existingSession && /^[a-zA-Z0-9_-]{8,64}$/.test(existingSession)) {
      sessionId = existingSession;
      visitNumber = Math.max(1, prevCount);
      isReturning = visitNumber > 1;
    } else {
      sessionId = generateCompactId('s');
      visitNumber = Math.min(100000, prevCount + 1);
      isReturning = prevCount >= 1;
      window.sessionStorage.setItem(SESSION_ID_KEY, sessionId);
      window.localStorage.setItem(VISIT_COUNT_KEY, String(visitNumber));
    }
  } catch {
    anonPlayerId = generateCompactId('p');
    sessionId = generateCompactId('s');
  }

  return { anonPlayerId, sessionId, visitNumber, isReturning };
}

function isLikelyAutomatedBrowser(): boolean {
  if (typeof navigator === 'undefined') return true;
  const ua = navigator.userAgent.toLowerCase();
  if ((navigator as Navigator & { webdriver?: boolean }).webdriver) return true;
  return /bot|crawler|spider|headlesschrome|lighthouse/.test(ua);
}

/**
 * Records one anonymous game open / session per browser tab session.
 * Never counts game opens as APK downloads and stores zero PII.
 */
export async function recordGameSessionIfNeeded(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;
  if (isLikelyAutomatedBrowser()) return;

  try {
    if (window.sessionStorage.getItem(SESSION_SENT_KEY) === '1') {
      return;
    }
    window.sessionStorage.setItem(SESSION_SENT_KEY, '1');
  } catch {
    // proceed carefully
  }

  const { anonPlayerId, sessionId, visitNumber, isReturning } =
    getAnonymousPlayerIdentity();
  const utm = getOrCaptureUtmAttribution();
  const now = new Date();
  const dayKey = now.toISOString().slice(0, 10);
  const monthKey = dayKey.slice(0, 7);

  const payload = {
    sessionId,
    anonPlayerId,
    isReturning,
    visitNumber,
    utmSource: utm.utmSource,
    utmMedium: utm.utmMedium,
    utmCampaign: utm.utmCampaign,
    referrerHost: utm.referrerHost,
    deviceType: getDeviceType(),
    dayKey,
    monthKey,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'player_sessions', sessionId), payload);
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (msg.includes('permission') || msg.includes('insufficient')) {
      handleFirestoreError(error, OperationType.CREATE, `player_sessions/${sessionId}`);
    }
    // Offline PWA or transient network errors remain non-fatal to gameplay
    try {
      window.sessionStorage.removeItem(SESSION_SENT_KEY);
    } catch {
      // ignore
    }
  }
}

export interface TrackedApkDownloadResult {
  status: 'recorded' | 'cooldown_dedup' | 'error';
  apkConfigured: boolean;
  downloadUrl: string | null;
  downloadId?: string;
}

/**
 * Explicitly initiates a server-validated APK download request (never triggered on page visit).
 */
export async function initiateTrackedApkDownload(overrides?: {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}): Promise<TrackedApkDownloadResult> {
  const utm = getOrCaptureUtmAttribution();
  const { anonPlayerId } = getAnonymousPlayerIdentity();
  const devType = getDeviceType();
  const platform: 'android' | 'web' | 'other' =
    devType === 'android' ? 'android' : devType === 'desktop' || devType === 'ios' ? 'web' : 'other';

  const res = await fetch('/api/download-apk/receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      anonPlayerId,
      utmSource: sanitizeUtmSource(overrides?.utmSource ?? utm.utmSource),
      utmMedium: sanitizeUtmMedium(overrides?.utmMedium ?? utm.utmMedium),
      utmCampaign: sanitizeUtmCampaign(overrides?.utmCampaign ?? utm.utmCampaign),
      platform,
    }),
  });

  if (!res.ok) {
    return { status: 'error', apkConfigured: false, downloadUrl: null };
  }

  const data = (await res.json()) as {
    status: 'recorded' | 'cooldown_dedup';
    apkConfigured: boolean;
    downloadUrl: string | null;
    record: {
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
    } | null;
  };

  if (data.status === 'recorded' && data.record) {
    const rec = data.record;
    try {
      await setDoc(doc(db, 'download_events', rec.downloadId), {
        downloadId: rec.downloadId,
        visitorHash: rec.visitorHash,
        isUniqueDownload: rec.isUniqueDownload,
        utmSource: rec.utmSource,
        utmMedium: rec.utmMedium,
        utmCampaign: rec.utmCampaign,
        platform: rec.platform,
        serverReceipt: rec.serverReceipt,
        dayKey: rec.dayKey,
        monthKey: rec.monthKey,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      if (msg.includes('permission') || msg.includes('insufficient')) {
        handleFirestoreError(error, OperationType.CREATE, `download_events/${rec.downloadId}`);
      }
    }
  }

  if (data.downloadUrl) {
    const link = document.createElement('a');
    link.href = data.downloadUrl;
    link.download = 'Ayodhya-GTA-Edition.apk';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return {
    status: data.status,
    apkConfigured: data.apkConfigured,
    downloadUrl: data.downloadUrl,
    downloadId: data.record?.downloadId,
  };
}
