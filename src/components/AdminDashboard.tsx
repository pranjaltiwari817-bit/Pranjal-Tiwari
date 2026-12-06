import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  Activity,
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  OWNER_EMAIL,
  OperationType,
  auth,
  db,
  ensureOwnerAdminDoc,
  handleFirestoreError,
  isVerifiedOwner,
  signInOwnerWithGoogle,
  signOutOwner,
} from '../firebase';

interface PlayerSessionRecord {
  sessionId: string;
  anonPlayerId: string;
  isReturning: boolean;
  visitNumber: number;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  referrerHost: string;
  deviceType: string;
  dayKey: string;
  monthKey: string;
  createdAtMs: number;
}

interface DownloadEventRecord {
  downloadId: string;
  visitorHash: string;
  isUniqueDownload: boolean;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  platform: string;
  serverReceipt: string;
  dayKey: string;
  monthKey: string;
  createdAtMs: number;
  verifiedByServer: boolean;
}

interface ServerStatsResponse {
  totalDownloads: number;
  uniqueDownloads: number;
  repeatDownloads: number;
  todayDownloads: number;
  todayUniqueDownloads: number;
  botRequestsBlocked: number;
  rateLimitedBlocked: number;
  apkUrlConfigured: boolean;
  recentDownloads: Array<{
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
  }>;
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (
    ts &&
    typeof ts === 'object' &&
    'toMillis' in ts &&
    typeof (ts as { toMillis: unknown }).toMillis === 'function'
  ) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export const AdminDashboard: React.FC = () => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<PlayerSessionRecord[]>([]);
  const [downloads, setDownloads] = useState<DownloadEventRecord[]>([]);
  const [botBlockedCount, setBotBlockedCount] = useState(0);
  const [rateBlockedCount, setRateBlockedCount] = useState(0);
  const [unverifiedSkipped, setUnverifiedSkipped] = useState(0);
  const [apkUrlConfigured, setApkUrlConfigured] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const [chartMode, setChartMode] = useState<'daily' | 'monthly'>('daily');
  const [activityFilter, setActivityFilter] = useState<
    'all' | 'downloads' | 'sessions' | 'instagram'
  >('all');

  // Instagram UTM Link Builder state
  const [linkTarget, setLinkTarget] = useState<'apk' | 'game'>('apk');
  const [linkMedium, setLinkMedium] = useState('bio');
  const [linkCampaign, setLinkCampaign] = useState('ayodhya_launch');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const ownerVerified = isVerifiedOwner(user);

  const loadAnalytics = useCallback(async () => {
    if (!user || !isVerifiedOwner(user)) return;
    setLoadingData(true);
    setDataError(null);

    try {
      await ensureOwnerAdminDoc(user);
      const idToken = await user.getIdToken();

      // 1. Fetch Firestore player sessions (owner-only read via rules)
      let firestoreSessions: PlayerSessionRecord[] = [];
      try {
        const sessSnap = await getDocs(
          query(
            collection(db, 'player_sessions'),
            orderBy('createdAt', 'desc'),
            limit(1000)
          )
        );
        firestoreSessions = sessSnap.docs.map((d) => {
          const data = d.data();
          return {
            sessionId: String(data.sessionId || d.id),
            anonPlayerId: String(data.anonPlayerId || ''),
            isReturning: Boolean(data.isReturning),
            visitNumber: Number(data.visitNumber || 1),
            utmSource: String(data.utmSource || 'direct'),
            utmMedium: String(data.utmMedium || ''),
            utmCampaign: String(data.utmCampaign || ''),
            referrerHost: String(data.referrerHost || ''),
            deviceType: String(data.deviceType || 'other'),
            dayKey: String(data.dayKey || ''),
            monthKey: String(data.monthKey || ''),
            createdAtMs: timestampToMs(data.createdAt),
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'player_sessions');
      }

      // 2. Fetch Firestore download_events (owner-only read via rules)
      let firestoreDownloads: DownloadEventRecord[] = [];
      try {
        const dlSnap = await getDocs(
          query(
            collection(db, 'download_events'),
            orderBy('createdAt', 'desc'),
            limit(1000)
          )
        );
        firestoreDownloads = dlSnap.docs.map((d) => {
          const data = d.data();
          return {
            downloadId: String(data.downloadId || d.id),
            visitorHash: String(data.visitorHash || ''),
            isUniqueDownload: Boolean(data.isUniqueDownload),
            utmSource: String(data.utmSource || 'direct'),
            utmMedium: String(data.utmMedium || ''),
            utmCampaign: String(data.utmCampaign || ''),
            platform: String(data.platform || 'other'),
            serverReceipt: String(data.serverReceipt || ''),
            dayKey: String(data.dayKey || ''),
            monthKey: String(data.monthKey || ''),
            createdAtMs: timestampToMs(data.createdAt),
            verifiedByServer: false,
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'download_events');
      }

      // 3. Verify Firestore receipts against Express server HMAC + pull direct server downloads
      let serverStats: ServerStatsResponse | null = null;
      const verifiedSet = new Set<string>();
      let unverified = 0;

      try {
        const [statsRes, verifyRes] = await Promise.all([
          fetch('/api/admin/stats', {
            headers: { Authorization: `Bearer ${idToken}` },
          }),
          fetch('/api/admin/verify-downloads', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              items: firestoreDownloads.map((d) => ({
                downloadId: d.downloadId,
                visitorHash: d.visitorHash,
                isUniqueDownload: d.isUniqueDownload,
                utmSource: d.utmSource,
                dayKey: d.dayKey,
                serverReceipt: d.serverReceipt,
              })),
            }),
          }),
        ]);

        if (statsRes.ok) {
          serverStats = (await statsRes.json()) as ServerStatsResponse;
        }
        if (verifyRes.ok) {
          const vData = (await verifyRes.json()) as {
            verifiedIds: string[];
            unverifiedCount: number;
          };
          for (const id of vData.verifiedIds || []) verifiedSet.add(id);
          unverified = Number(vData.unverifiedCount || 0);
        }
      } catch {
        // Server verification unreachable (e.g., offline) — keep Firestore docs marked unverified
      }

      const mergedMap = new Map<string, DownloadEventRecord>();
      for (const item of firestoreDownloads) {
        const isVerified = verifiedSet.has(item.downloadId);
        if (isVerified) {
          mergedMap.set(item.downloadId, { ...item, verifiedByServer: true });
        }
      }

      // Sync direct server /api/download-apk events (e.g., Instagram bio link hits) into Firestore
      if (serverStats?.recentDownloads) {
        for (const srv of serverStats.recentDownloads) {
          if (!mergedMap.has(srv.downloadId)) {
            const rec: DownloadEventRecord = {
              downloadId: srv.downloadId,
              visitorHash: srv.visitorHash,
              isUniqueDownload: srv.isUniqueDownload,
              utmSource: srv.utmSource,
              utmMedium: srv.utmMedium,
              utmCampaign: srv.utmCampaign,
              platform: srv.platform,
              serverReceipt: srv.serverReceipt,
              dayKey: srv.dayKey,
              monthKey: srv.monthKey,
              createdAtMs: Date.parse(srv.createdAtIso) || Date.now(),
              verifiedByServer: true,
            };
            mergedMap.set(srv.downloadId, rec);

            // Persist server-only direct download to Firestore so it survives server restarts
            try {
              await setDoc(doc(db, 'download_events', srv.downloadId), {
                downloadId: srv.downloadId,
                visitorHash: srv.visitorHash,
                isUniqueDownload: srv.isUniqueDownload,
                utmSource: srv.utmSource,
                utmMedium: srv.utmMedium,
                utmCampaign: srv.utmCampaign,
                platform: srv.platform,
                serverReceipt: srv.serverReceipt,
                dayKey: srv.dayKey,
                monthKey: srv.monthKey,
                createdAt: serverTimestamp(),
              });
            } catch {
              // Non-fatal sync error
            }
          }
        }
      }

      const mergedDownloads = Array.from(mergedMap.values()).sort(
        (a, b) => b.createdAtMs - a.createdAtMs
      );

      setSessions(firestoreSessions);
      setDownloads(mergedDownloads);
      setBotBlockedCount(serverStats?.botRequestsBlocked ?? 0);
      setRateBlockedCount(serverStats?.rateLimitedBlocked ?? 0);
      setApkUrlConfigured(serverStats?.apkUrlConfigured ?? false);
      setUnverifiedSkipped(unverified);
      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to load analytics data.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && ownerVerified) {
      void loadAnalytics();
    }
  }, [authReady, ownerVerified, loadAnalytics]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInOwnerWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In cancelled or failed.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  // Aggregated real metrics
  const metrics = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const ms24h = now.getTime() - 86_400_000;
    const ms7d = now.getTime() - 7 * 86_400_000;
    const ms30d = now.getTime() - 30 * 86_400_000;

    // Downloads
    const totalDownloads = downloads.length;
    const uniqueDownloadVisitors = new Set<string>();
    let uniqueDownloads = 0;
    let todayDownloads = 0;
    let todayUniqueDownloads = 0;

    for (const d of downloads) {
      if (d.isUniqueDownload && d.visitorHash) {
        uniqueDownloadVisitors.add(d.visitorHash);
        uniqueDownloads += 1;
      }
      if (d.dayKey === todayKey) {
        todayDownloads += 1;
        if (d.isUniqueDownload) todayUniqueDownloads += 1;
      }
    }
    const uniqueDownloadCount = Math.max(uniqueDownloads, uniqueDownloadVisitors.size);
    const repeatDownloads = Math.max(0, totalDownloads - uniqueDownloadCount);

    // Players & Sessions
    const uniquePlayerIds = new Set<string>();
    const returningPlayerIds = new Set<string>();
    const dauSet = new Set<string>();
    const wauSet = new Set<string>();
    const mauSet = new Set<string>();

    for (const s of sessions) {
      if (s.anonPlayerId) {
        uniquePlayerIds.add(s.anonPlayerId);
        if (s.isReturning || s.visitNumber > 1) {
          returningPlayerIds.add(s.anonPlayerId);
        }
        if (s.createdAtMs >= ms24h || s.dayKey === todayKey) {
          dauSet.add(s.anonPlayerId);
        }
        if (s.createdAtMs >= ms7d) {
          wauSet.add(s.anonPlayerId);
        }
        if (s.createdAtMs >= ms30d) {
          mauSet.add(s.anonPlayerId);
        }
      }
    }

    // Traffic Sources (Instagram vs Others)
    const sourceStats = new Map<
      string,
      { sessions: number; uniquePlayers: Set<string>; downloads: number; uniqueDownloads: number }
    >();
    const campaignStats = new Map<string, { source: string; sessions: number; downloads: number }>();

    const ensureSource = (src: string) => {
      const key = src || 'direct';
      if (!sourceStats.has(key)) {
        sourceStats.set(key, {
          sessions: 0,
          uniquePlayers: new Set<string>(),
          downloads: 0,
          uniqueDownloads: 0,
        });
      }
      return sourceStats.get(key)!;
    };

    for (const s of sessions) {
      const entry = ensureSource(s.utmSource);
      entry.sessions += 1;
      if (s.anonPlayerId) entry.uniquePlayers.add(s.anonPlayerId);

      if (s.utmCampaign) {
        const cKey = `${s.utmSource}:${s.utmCampaign}`;
        const existingC = campaignStats.get(cKey) || {
          source: s.utmSource,
          sessions: 0,
          downloads: 0,
        };
        existingC.sessions += 1;
        campaignStats.set(cKey, existingC);
      }
    }

    for (const d of downloads) {
      const entry = ensureSource(d.utmSource);
      entry.downloads += 1;
      if (d.isUniqueDownload) entry.uniqueDownloads += 1;

      if (d.utmCampaign) {
        const cKey = `${d.utmSource}:${d.utmCampaign}`;
        const existingC = campaignStats.get(cKey) || {
          source: d.utmSource,
          sessions: 0,
          downloads: 0,
        };
        existingC.downloads += 1;
        campaignStats.set(cKey, existingC);
      }
    }

    const instagram = ensureSource('instagram');
    const otherSourcesList = Array.from(sourceStats.entries())
      .map(([name, val]) => ({
        name,
        sessions: val.sessions,
        uniquePlayers: val.uniquePlayers.size,
        downloads: val.downloads,
        uniqueDownloads: val.uniqueDownloads,
      }))
      .sort((a, b) => b.sessions + b.downloads - (a.sessions + a.downloads));

    // Daily Chart (last 14 days)
    const dailySeries: Array<{
      label: string;
      key: string;
      downloads: number;
      sessions: number;
    }> = [];
    for (let i = 13; i >= 0; i--) {
      const dt = new Date(now.getTime() - i * 86_400_000);
      const key = dt.toISOString().slice(0, 10);
      const label = key.slice(5);
      dailySeries.push({
        key,
        label,
        downloads: downloads.filter((d) => d.dayKey === key).length,
        sessions: sessions.filter((s) => s.dayKey === key).length,
      });
    }

    // Monthly Chart (last 6 months)
    const monthlySeries: Array<{
      label: string;
      key: string;
      downloads: number;
      sessions: number;
    }> = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = dt.toISOString().slice(0, 7);
      monthlySeries.push({
        key,
        label: key,
        downloads: downloads.filter((d) => d.monthKey === key).length,
        sessions: sessions.filter((s) => s.monthKey === key).length,
      });
    }

    const campaigns = Array.from(campaignStats.entries())
      .map(([compound, data]) => ({
        campaign: compound.split(':').slice(1).join(':'),
        source: data.source,
        sessions: data.sessions,
        downloads: data.downloads,
      }))
      .sort((a, b) => b.sessions + b.downloads - (a.sessions + a.downloads));

    return {
      totalDownloads,
      uniqueDownloads: uniqueDownloadCount,
      repeatDownloads,
      todayDownloads,
      todayUniqueDownloads,
      totalSessions: sessions.length,
      totalPlayers: uniquePlayerIds.size,
      returningPlayers: returningPlayerIds.size,
      dau: dauSet.size,
      wau: wauSet.size,
      mau: mauSet.size,
      instagramSessions: instagram.sessions,
      instagramUniquePlayers: instagram.uniquePlayers.size,
      instagramDownloads: instagram.downloads,
      otherSourcesList,
      campaigns,
      dailySeries,
      monthlySeries,
    };
  }, [downloads, sessions]);

  const activeSeries =
    chartMode === 'daily' ? metrics.dailySeries : metrics.monthlySeries;
  const maxChartValue = Math.max(
    1,
    ...activeSeries.flatMap((pt) => [pt.downloads, pt.sessions])
  );

  const recentActivity = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'download' | 'session';
      createdAtMs: number;
      dayKey: string;
      utmSource: string;
      utmMedium: string;
      utmCampaign: string;
      badge: string;
      platform: string;
    }> = [];

    for (const d of downloads) {
      items.push({
        id: d.downloadId,
        kind: 'download',
        createdAtMs: d.createdAtMs,
        dayKey: d.dayKey,
        utmSource: d.utmSource,
        utmMedium: d.utmMedium,
        utmCampaign: d.utmCampaign,
        badge: d.isUniqueDownload ? 'Unique APK' : 'Repeat Click',
        platform: d.platform,
      });
    }

    for (const s of sessions) {
      items.push({
        id: s.sessionId,
        kind: 'session',
        createdAtMs: s.createdAtMs,
        dayKey: s.dayKey,
        utmSource: s.utmSource,
        utmMedium: s.utmMedium,
        utmCampaign: s.utmCampaign,
        badge: s.isReturning ? `Returning #${s.visitNumber}` : 'New Player',
        platform: s.deviceType,
      });
    }

    return items
      .filter((item) => {
        if (activityFilter === 'downloads') return item.kind === 'download';
        if (activityFilter === 'sessions') return item.kind === 'session';
        if (activityFilter === 'instagram') return item.utmSource === 'instagram';
        return true;
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 60);
  }, [downloads, sessions, activityFilter]);

  const generatedInstagramUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://example.com';
    const path = linkTarget === 'apk' ? '/api/download-apk' : '/';
    const params = new URLSearchParams({
      utm_source: 'instagram',
      utm_medium: linkMedium.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_') || 'bio',
      utm_campaign:
        linkCampaign.trim().replace(/[^a-zA-Z0-9_-]+/g, '_') || 'ayodhya_launch',
    });
    return `${origin}${path}?${params.toString()}`;
  }, [linkTarget, linkMedium, linkCampaign]);

  const handleCopyInstagramLink = async () => {
    try {
      await navigator.clipboard.writeText(generatedInstagramUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleExportCsv = () => {
    const lines: string[] = [];
    lines.push(
      ['Section', 'Timestamp', 'Day', 'Source', 'Medium', 'Campaign', 'Platform', 'Tag', 'ID']
        .map(escapeCsvCell)
        .join(',')
    );

    lines.push(
      [
        'KPI_SUMMARY',
        new Date().toISOString(),
        new Date().toISOString().slice(0, 10),
        'all',
        'summary',
        'metrics',
        'all',
        `TotalDL=${metrics.totalDownloads};UniqueDL=${metrics.uniqueDownloads};TodayDL=${metrics.todayDownloads};TotalPlayers=${metrics.totalPlayers};Sessions=${metrics.totalSessions};DAU=${metrics.dau};WAU=${metrics.wau};MAU=${metrics.mau};IG_Sessions=${metrics.instagramSessions};IG_DL=${metrics.instagramDownloads}`,
        'summary',
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    for (const d of downloads) {
      lines.push(
        [
          'APK_DOWNLOAD',
          new Date(d.createdAtMs).toISOString(),
          d.dayKey,
          d.utmSource,
          d.utmMedium,
          d.utmCampaign,
          d.platform,
          d.isUniqueDownload ? 'unique' : 'repeat',
          d.downloadId,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    for (const s of sessions) {
      lines.push(
        [
          'PLAYER_SESSION',
          new Date(s.createdAtMs).toISOString(),
          s.dayKey,
          s.utmSource,
          s.utmMedium,
          s.utmCampaign,
          s.deviceType,
          s.isReturning ? 'returning' : 'new',
          s.sessionId,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ayodhya-gta-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080B10] p-6 text-slate-200">
        <div className="text-sm font-medium tracking-wide text-slate-400">
          Verifying owner session...
        </div>
      </div>
    );
  }

  // Login Gate (Unauthenticated)
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080B10] p-4 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0F141E] p-6 shadow-2xl sm:p-8">
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-amber-400">
            <ShieldCheck className="h-4 w-4" />
            <span>AYODHYA GTA · PRIVATE ADMIN</span>
          </div>
          <h1 className="font-display mt-2 text-2xl font-bold text-white">
            Owner Analytics Console
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Restricted access. Sign in with the verified owner Google account to view APK download tracking, active player metrics, and Instagram UTM conversions.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/50 p-3 text-xs text-red-200">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleSignIn()}
            className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>

          <a
            href="/"
            className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Return to Game</span>
          </a>
        </div>
      </div>
    );
  }

  // Unauthorized Non-Owner Gate
  if (!ownerVerified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080B10] p-4 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-red-500/35 bg-[#0F141E] p-6 shadow-2xl">
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-red-400">
            <ShieldAlert className="h-4 w-4" />
            <span>ACCESS DENIED</span>
          </div>
          <h1 className="font-display mt-2 text-xl font-bold text-white">
            Owner Account Required
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Signed in as <span className="font-semibold text-white">{user.email}</span>. This analytics dashboard is strictly locked to the verified owner account ({OWNER_EMAIL}).
          </p>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => void signOutOwner()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#161D2B] py-2.5 text-xs font-semibold text-white hover:border-amber-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
            <a
              href="/"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950"
            >
              <span>Back to Game</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080B10] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0B0F17]/95 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-amber-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>AYODHYA GTA · OWNER ANALYTICS</span>
            </div>
            <h1 className="font-display text-lg font-bold text-white sm:text-xl">
              Live Telemetry &amp; APK Downloads
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAnalytics()}
              disabled={loadingData}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#141A26] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>

            <a
              href="/"
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#141A26] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-white/30"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Game</span>
            </a>

            <button
              type="button"
              onClick={() => void signOutOwner()}
              className="flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/40 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-950/70"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6">
        {/* Status strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0F141E] px-4 py-2.5 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Owner: <strong className="text-white">{user.email}</strong>
            </span>
            <span>
              APK Target:{' '}
              <strong className={apkUrlConfigured ? 'text-emerald-400' : 'text-amber-300'}>
                {apkUrlConfigured ? 'Connected' : 'Pending APK_DOWNLOAD_URL (Fallback Portal Active)'}
              </strong>
            </span>
            {botBlockedCount + rateBlockedCount > 0 && (
              <span className="text-emerald-300">
                Filtered: {botBlockedCount} bots · {rateBlockedCount} rate-limited
              </span>
            )}
            {unverifiedSkipped > 0 && (
              <span className="text-red-300">
                Rejected {unverifiedSkipped} unverified receipt(s)
              </span>
            )}
          </div>
          {lastUpdated && (
            <span className="font-mono-tabular text-[11px] text-slate-400">
              Updated {lastUpdated}
            </span>
          )}
        </div>

        {dataError && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-3 text-xs text-red-200">
            {dataError}
          </div>
        )}

        {/* Primary 4 KPI Cards */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#0F141E] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Total Downloads</span>
              <Download className="h-4 w-4 text-amber-400" />
            </div>
            <div className="font-mono-tabular mt-2 text-2xl font-bold text-white sm:text-3xl">
              {metrics.totalDownloads.toLocaleString()}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-400">
              <span className="text-emerald-400 font-semibold">
                {metrics.uniqueDownloads} unique
              </span>
              <span>·</span>
              <span>{metrics.repeatDownloads} repeat clicks</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0F141E] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Total Players</span>
              <Users className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="font-mono-tabular mt-2 text-2xl font-bold text-white sm:text-3xl">
              {metrics.totalPlayers.toLocaleString()}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-400">
              <span className="text-amber-300 font-semibold">
                {metrics.totalSessions} opens
              </span>
              <span>·</span>
              <span>{metrics.returningPlayers} returning</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0F141E] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Today&apos;s Downloads</span>
              <TrendingUp className="h-4 w-4 text-amber-400" />
            </div>
            <div className="font-mono-tabular mt-2 text-2xl font-bold text-white sm:text-3xl">
              {metrics.todayDownloads.toLocaleString()}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              <span className="text-emerald-400 font-semibold">
                {metrics.todayUniqueDownloads} unique
              </span>{' '}
              downloaded today
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0F141E] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Active Players</span>
              <Activity className="h-4 w-4 text-sky-400" />
            </div>
            <div className="font-mono-tabular mt-2 text-2xl font-bold text-white sm:text-3xl">
              {metrics.dau.toLocaleString()}
              <span className="ml-1.5 text-xs font-normal text-slate-400">DAU</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-400">
              <span>WAU: <strong className="text-slate-200">{metrics.wau}</strong></span>
              <span>·</span>
              <span>MAU: <strong className="text-slate-200">{metrics.mau}</strong></span>
            </div>
          </div>
        </section>

        {/* Graphs + Instagram Breakdown */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Daily / Monthly Chart */}
          <div className="rounded-2xl border border-white/10 bg-[#0F141E] p-4 lg:col-span-2 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-amber-400" />
                <h2 className="font-display text-base font-bold text-white">
                  {chartMode === 'daily' ? 'Daily Performance (14 Days)' : 'Monthly Performance (6 Months)'}
                </h2>
              </div>
              <div className="flex rounded-xl border border-white/10 bg-[#0A0E15] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setChartMode('daily')}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    chartMode === 'daily'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('monthly')}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    chartMode === 'monthly'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-4 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-400" />
                APK Downloads
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                Game Sessions
              </span>
            </div>

            <div className="mt-4 flex h-52 items-end gap-1.5 overflow-x-auto pb-2 sm:gap-2">
              {activeSeries.map((pt) => {
                const dlPct = Math.round((pt.downloads / maxChartValue) * 100);
                const sessPct = Math.round((pt.sessions / maxChartValue) * 100);
                return (
                  <div
                    key={pt.key}
                    className="flex min-w-[28px] flex-1 flex-col items-center gap-1.5"
                    title={`${pt.key}: ${pt.downloads} downloads, ${pt.sessions} sessions`}
                  >
                    <div className="font-mono-tabular text-[10px] text-slate-400">
                      {pt.downloads + pt.sessions > 0 ? `${pt.downloads}/${pt.sessions}` : '0'}
                    </div>
                    <div className="flex h-36 w-full items-end justify-center gap-1 rounded-lg bg-[#090C12] px-1 pt-2">
                      <div
                        className="w-2.5 rounded-t bg-amber-400 transition-all sm:w-3"
                        style={{ height: `${Math.max(pt.downloads > 0 ? 6 : 2, dlPct)}%` }}
                      />
                      <div
                        className="w-2.5 rounded-t bg-emerald-400 transition-all sm:w-3"
                        style={{ height: `${Math.max(pt.sessions > 0 ? 6 : 2, sessPct)}%` }}
                      />
                    </div>
                    <div className="font-mono-tabular text-[10px] text-slate-400">
                      {pt.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instagram & Traffic Sources */}
          <div className="rounded-2xl border border-white/10 bg-[#0F141E] p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Instagram className="h-4 w-4 text-pink-400" />
              <h2 className="font-display text-base font-bold text-white">
                Instagram &amp; Traffic Sources
              </h2>
            </div>

            <div className="mt-3 rounded-xl border border-pink-500/25 bg-pink-950/20 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-pink-300">
                Instagram Highlight
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="font-mono-tabular text-lg font-bold text-white">
                    {metrics.instagramSessions}
                  </div>
                  <div className="text-[10px] text-slate-400">Sessions</div>
                </div>
                <div>
                  <div className="font-mono-tabular text-lg font-bold text-white">
                    {metrics.instagramUniquePlayers}
                  </div>
                  <div className="text-[10px] text-slate-400">Players</div>
                </div>
                <div>
                  <div className="font-mono-tabular text-lg font-bold text-amber-300">
                    {metrics.instagramDownloads}
                  </div>
                  <div className="text-[10px] text-slate-400">APK DLs</div>
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {metrics.otherSourcesList.length === 0 ? (
                <div className="rounded-xl border border-white/5 bg-[#0A0E15] p-3 text-xs text-slate-400">
                  No traffic sources recorded yet. Share your UTM links below to begin tracking.
                </div>
              ) : (
                metrics.otherSourcesList.map((src) => (
                  <div
                    key={src.name}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0A0E15] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold capitalize text-white">
                        {src.name}
                      </span>
                      <span className="ml-2 text-[11px] text-slate-400">
                        {src.uniquePlayers} players
                      </span>
                    </div>
                    <div className="font-mono-tabular flex items-center gap-2.5 text-[11px]">
                      <span className="text-emerald-300">{src.sessions} sess</span>
                      <span className="text-amber-300">{src.downloads} DL</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Instagram Link Builder + Campaigns */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#0F141E] p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-base font-bold text-white">
                Instagram Campaign Link Generator
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Generate tracked UTM URLs for Instagram Bio, Stories, or Reels. APK links validate and count downloads server-side before redirecting.
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                  Destination
                </label>
                <select
                  value={linkTarget}
                  onChange={(e) => setLinkTarget(e.target.value as 'apk' | 'game')}
                  className="w-full rounded-xl border border-white/15 bg-[#0A0E15] px-3 py-2 text-xs text-white"
                >
                  <option value="apk">APK Download (/api/download-apk)</option>
                  <option value="game">Play Game (/?utm_source=...)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                  Placement (utm_medium)
                </label>
                <input
                  type="text"
                  value={linkMedium}
                  onChange={(e) => setLinkMedium(e.target.value)}
                  placeholder="bio / story / reel"
                  className="w-full rounded-xl border border-white/15 bg-[#0A0E15] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                  Campaign (utm_campaign)
                </label>
                <input
                  type="text"
                  value={linkCampaign}
                  onChange={(e) => setLinkCampaign(e.target.value)}
                  placeholder="ayodhya_launch"
                  className="w-full rounded-xl border border-white/15 bg-[#0A0E15] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                readOnly
                value={generatedInstagramUrl}
                className="flex-1 rounded-xl border border-white/10 bg-[#090C12] px-3 py-2 font-mono text-[11px] text-amber-200"
              />
              <button
                type="button"
                onClick={() => void handleCopyInstagramLink()}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0F141E] p-4 sm:p-5">
            <h2 className="font-display text-base font-bold text-white">
              Campaign Breakdown
            </h2>
            <div className="mt-3 space-y-2">
              {metrics.campaigns.length === 0 ? (
                <div className="rounded-xl border border-white/5 bg-[#0A0E15] p-4 text-xs text-slate-400">
                  No tagged UTM campaigns recorded yet. Links containing <code className="text-amber-300">utm_campaign</code> will appear here automatically.
                </div>
              ) : (
                metrics.campaigns.slice(0, 8).map((c) => (
                  <div
                    key={`${c.source}:${c.campaign}`}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0A0E15] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{c.campaign}</div>
                      <div className="text-[11px] capitalize text-slate-400">
                        Source: {c.source}
                      </div>
                    </div>
                    <div className="font-mono-tabular flex gap-3 text-[11px]">
                      <span className="text-emerald-300">{c.sessions} sessions</span>
                      <span className="text-amber-300">{c.downloads} downloads</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Recent Activity Log */}
        <section className="rounded-2xl border border-white/10 bg-[#0F141E] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-white">
              Recent Activity
            </h2>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  ['all', 'All'],
                  ['downloads', 'APK Downloads'],
                  ['sessions', 'Player Sessions'],
                  ['instagram', 'Instagram'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActivityFilter(id)}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    activityFilter === id
                      ? 'bg-amber-500 text-slate-950'
                      : 'border border-white/10 bg-[#0A0E15] text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            {recentActivity.length === 0 ? (
              <div className="rounded-xl border border-white/5 bg-[#0A0E15] p-6 text-center text-xs text-slate-400">
                No matching activity recorded yet.
              </div>
            ) : (
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3">Event</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Source</th>
                    <th className="py-2 pr-3">Campaign</th>
                    <th className="py-2 pr-3">Platform</th>
                    <th className="py-2 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {recentActivity.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-3 font-semibold text-white">
                        {item.kind === 'download' ? 'APK Download' : 'Game Session'}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            item.kind === 'download'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-slate-200">
                        {item.utmSource}
                        {item.utmMedium ? ` · ${item.utmMedium}` : ''}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-300">
                        {item.utmCampaign || '—'}
                      </td>
                      <td className="py-2.5 pr-3 uppercase text-slate-400">
                        {item.platform}
                      </td>
                      <td className="font-mono-tabular py-2.5 text-right text-slate-400">
                        {new Date(item.createdAtMs).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
