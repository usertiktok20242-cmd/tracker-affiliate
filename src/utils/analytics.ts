import {
  MONTHLY_TARGET_RM,
  PLATFORMS,
  WEEKLY_TARGET_RM,
  type AffiliateAccount,
  type Platform,
  type ProductCategory,
  type VideoRecord,
} from '../types/affiliate';

const MALAY_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mac',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Ogo',
  'Sep',
  'Okt',
  'Nov',
  'Dis',
];

const MALAY_DAYS_SHORT = ['Aha', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDateMY(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [, m, d] = dateStr.split('-').map(Number);
  return `${d} ${MALAY_MONTHS_SHORT[(m || 1) - 1]}`;
}

export function formatRM(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `RM${safe.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('en-MY');
}

export function getCurrentWeekRange(refDate = new Date()): { start: string; end: string; label: string } {
  const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const start = toISODate(monday);
  const end = toISODate(sunday);
  return {
    start,
    end,
    label: `${formatShortDateMY(start)} – ${formatShortDateMY(end)}`,
  };
}

export function getCurrentMonthRange(refDate = new Date()): { start: string; end: string; label: string; key: string } {
  const y = refDate.getFullYear();
  const m = refDate.getMonth();
  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const key = `${y}-${String(m + 1).padStart(2, '0')}`;
  return {
    start: toISODate(first),
    end: toISODate(last),
    label: `${MALAY_MONTHS_SHORT[m]} ${y}`,
    key,
  };
}

export function resolveAccountLabel(
  video: VideoRecord,
  accountsMap: Map<string, AffiliateAccount>
): { nama: string; platform: Platform } {
  const current = accountsMap.get(video.accountId);
  if (current) {
    return { nama: current.nama, platform: current.platform };
  }
  return { nama: video.accountName, platform: video.platform };
}

export interface PlatformBreakdownItem {
  platform: Platform;
  komisen: number;
  jualan: number;
  views: number;
  videoCount: number;
}

export interface CommissionSummary {
  weekRange: { start: string; end: string; label: string };
  monthRange: { start: string; end: string; label: string; key: string };
  weekTotal: number;
  monthTotal: number;
  weekTarget: number;
  monthTarget: number;
  weekPercent: number;
  monthPercent: number;
  weekRemaining: number;
  monthRemaining: number;
  weekByPlatform: PlatformBreakdownItem[];
  monthByPlatform: PlatformBreakdownItem[];
  recentMonths: { key: string; label: string; total: number; videos: number }[];
  recentWeeks: { label: string; start: string; total: number; videos: number }[];
}

function buildPlatformBreakdown(
  videos: VideoRecord[],
  accountsMap: Map<string, AffiliateAccount>
): PlatformBreakdownItem[] {
  const totals = new Map<Platform, PlatformBreakdownItem>();
  for (const p of PLATFORMS) {
    totals.set(p, { platform: p, komisen: 0, jualan: 0, views: 0, videoCount: 0 });
  }
  for (const v of videos) {
    const resolved = resolveAccountLabel(v, accountsMap);
    const entry = totals.get(resolved.platform);
    if (entry) {
      entry.komisen += v.komisen;
      entry.jualan += v.jualan;
      entry.views += v.views;
      entry.videoCount += 1;
    }
  }
  return Array.from(totals.values());
}

function getMondayKey(dateStr: string): string {
  const d = parseISODate(dateStr);
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return toISODate(d);
}

export function computeCommissionSummary(
  videos: VideoRecord[],
  accounts: AffiliateAccount[]
): CommissionSummary {
  const accountsMap = new Map(accounts.map((a) => [a.id, a]));
  const weekRange = getCurrentWeekRange();
  const monthRange = getCurrentMonthRange();

  const weekVideos = videos.filter((v) => v.tarikh >= weekRange.start && v.tarikh <= weekRange.end);
  const monthVideos = videos.filter((v) => v.tarikh >= monthRange.start && v.tarikh <= monthRange.end);

  const weekTotal = weekVideos.reduce((sum, v) => sum + v.komisen, 0);
  const monthTotal = monthVideos.reduce((sum, v) => sum + v.komisen, 0);

  const weekPercent = Math.min(100, Math.round((weekTotal / WEEKLY_TARGET_RM) * 100));
  const monthPercent = Math.min(100, Math.round((monthTotal / MONTHLY_TARGET_RM) * 100));

  // Group recent weeks (up to 6)
  const weekMap = new Map<string, { start: string; label: string; total: number; videos: number }>();
  for (const v of videos) {
    const monKey = getMondayKey(v.tarikh);
    const mon = parseISODate(monKey);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    const existing = weekMap.get(monKey) ?? {
      start: monKey,
      label: `${formatShortDateMY(monKey)} – ${formatShortDateMY(toISODate(sun))}`,
      total: 0,
      videos: 0,
    };
    existing.total += v.komisen;
    existing.videos += 1;
    weekMap.set(monKey, existing);
  }
  const recentWeeks = Array.from(weekMap.values())
    .sort((a, b) => b.start.localeCompare(a.start))
    .slice(0, 6);

  // Group recent months (up to 6)
  const monthMap = new Map<string, { key: string; label: string; total: number; videos: number }>();
  for (const v of videos) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.tarikh)) continue;
    const key = v.tarikh.slice(0, 7);
    const [y, m] = key.split('-').map(Number);
    const existing = monthMap.get(key) ?? {
      key,
      label: `${MALAY_MONTHS_SHORT[(m || 1) - 1]} ${y}`,
      total: 0,
      videos: 0,
    };
    existing.total += v.komisen;
    existing.videos += 1;
    monthMap.set(key, existing);
  }
  const recentMonths = Array.from(monthMap.values())
    .sort((a, b) => b.key.localeCompare(a.key))
    .slice(0, 6);

  return {
    weekRange,
    monthRange,
    weekTotal,
    monthTotal,
    weekTarget: WEEKLY_TARGET_RM,
    monthTarget: MONTHLY_TARGET_RM,
    weekPercent,
    monthPercent,
    weekRemaining: Math.max(0, WEEKLY_TARGET_RM - weekTotal),
    monthRemaining: Math.max(0, MONTHLY_TARGET_RM - monthTotal),
    weekByPlatform: buildPlatformBreakdown(weekVideos, accountsMap),
    monthByPlatform: buildPlatformBreakdown(monthVideos, accountsMap),
    recentWeeks,
    recentMonths,
  };
}

export interface AccountChartItem {
  accountId: string;
  nama: string;
  platform: Platform;
  komisen: number;
  jualan: number;
  views: number;
  videoCount: number;
  avgViews: number;
  commissionPerVideo: number;
}

export interface DailyVideoItem {
  tarikh: string;
  label: string;
  bilangan: number;
  views: number;
  komisen: number;
}

export interface HookPerformanceItem {
  hook: string;
  produk: string;
  accountName: string;
  views: number;
  klik: number;
  jualan: number;
  komisen: number;
  uses: number;
}

export interface CategoryProfitItem {
  kategori: ProductCategory;
  komisen: number;
  jualan: number;
  views: number;
  videoCount: number;
}

export interface RecommendationData {
  hasData: boolean;
  topAccount?: AccountChartItem;
  topHook?: HookPerformanceItem;
  topCategory?: CategoryProfitItem;
  headline: string;
  accountReason: string;
  hookReason: string;
}

export interface AnalyticsSummary {
  totalVideos: number;
  totalViews: number;
  totalClicks: number;
  totalSales: number;
  totalCommission: number;
  avgViewsPerVideo: number;
  commissionByAccount: AccountChartItem[];
  videosByDay: DailyVideoItem[];
  topHooksByViews: HookPerformanceItem[];
  topHooksBySales: HookPerformanceItem[];
  categoryProfits: CategoryProfitItem[];
  recommendation: RecommendationData;
}

export function computeAnalyticsSummary(
  videos: VideoRecord[],
  accounts: AffiliateAccount[]
): AnalyticsSummary {
  const accountsMap = new Map(accounts.map((a) => [a.id, a]));
  const totalVideos = videos.length;
  const totalViews = videos.reduce((s, v) => s + v.views, 0);
  const totalClicks = videos.reduce((s, v) => s + v.klik, 0);
  const totalSales = videos.reduce((s, v) => s + v.jualan, 0);
  const totalCommission = videos.reduce((s, v) => s + v.komisen, 0);
  const avgViewsPerVideo = totalVideos > 0 ? Math.round(totalViews / totalVideos) : 0;

  // Commission by account
  const accAgg = new Map<string, AccountChartItem>();
  for (const v of videos) {
    const resolved = resolveAccountLabel(v, accountsMap);
    const existing = accAgg.get(v.accountId) ?? {
      accountId: v.accountId,
      nama: resolved.nama,
      platform: resolved.platform,
      komisen: 0,
      jualan: 0,
      views: 0,
      videoCount: 0,
      avgViews: 0,
      commissionPerVideo: 0,
    };
    existing.komisen += v.komisen;
    existing.jualan += v.jualan;
    existing.views += v.views;
    existing.videoCount += 1;
    accAgg.set(v.accountId, existing);
  }
  const commissionByAccount = Array.from(accAgg.values())
    .map((item) => ({
      ...item,
      avgViews: item.videoCount > 0 ? Math.round(item.views / item.videoCount) : 0,
      commissionPerVideo: item.videoCount > 0 ? item.komisen / item.videoCount : 0,
    }))
    .sort((a, b) => b.komisen - a.komisen || b.jualan - a.jualan || b.views - a.views);

  // Videos by day (last 10 days up to today)
  const dailyMap = new Map<string, DailyVideoItem>();
  const today = new Date();
  for (let i = 9; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const iso = toISODate(d);
    dailyMap.set(iso, {
      tarikh: iso,
      label: `${MALAY_DAYS_SHORT[d.getDay()]} ${d.getDate()}`,
      bilangan: 0,
      views: 0,
      komisen: 0,
    });
  }
  for (const v of videos) {
    const entry = dailyMap.get(v.tarikh);
    if (entry) {
      entry.bilangan += 1;
      entry.views += v.views;
      entry.komisen += v.komisen;
    }
  }
  const videosByDay = Array.from(dailyMap.values());

  // Hooks aggregation (case-insensitive trimmed key)
  const hookAgg = new Map<string, HookPerformanceItem>();
  for (const v of videos) {
    const key = v.hook.trim().toLowerCase();
    const resolved = resolveAccountLabel(v, accountsMap);
    const existing = hookAgg.get(key) ?? {
      hook: v.hook.trim(),
      produk: v.produk,
      accountName: resolved.nama,
      views: 0,
      klik: 0,
      jualan: 0,
      komisen: 0,
      uses: 0,
    };
    existing.views += v.views;
    existing.klik += v.klik;
    existing.jualan += v.jualan;
    existing.komisen += v.komisen;
    existing.uses += 1;
    hookAgg.set(key, existing);
  }
  const allHooks = Array.from(hookAgg.values());
  const topHooksByViews = [...allHooks]
    .sort((a, b) => b.views - a.views || b.jualan - a.jualan)
    .slice(0, 5);
  const topHooksBySales = [...allHooks]
    .sort((a, b) => b.jualan - a.jualan || b.komisen - a.komisen || b.views - a.views)
    .slice(0, 5);

  // Category profit aggregation
  const catAgg = new Map<ProductCategory, CategoryProfitItem>();
  for (const v of videos) {
    const existing = catAgg.get(v.kategori) ?? {
      kategori: v.kategori,
      komisen: 0,
      jualan: 0,
      views: 0,
      videoCount: 0,
    };
    existing.komisen += v.komisen;
    existing.jualan += v.jualan;
    existing.views += v.views;
    existing.videoCount += 1;
    catAgg.set(v.kategori, existing);
  }
  const categoryProfits = Array.from(catAgg.values()).sort(
    (a, b) => b.komisen - a.komisen || b.jualan - a.jualan || b.views - a.views
  );

  // Simple rule-based recommendation (no AI)
  let recommendation: RecommendationData;
  if (totalVideos === 0) {
    recommendation = {
      hasData: false,
      headline: 'Rekod beberapa video dahulu untuk lihat cadangan automatik.',
      accountReason: 'Akaun terbaik akan dikesan selepas anda merekod komisen dan jualan.',
      hookReason: 'Hook terbaik akan dibandingkan berdasarkan jumlah jualan dan tontonan.',
    };
  } else {
    // Score accounts by commission + avg commission per video + sales
    const topAccount = [...commissionByAccount].sort((a, b) => {
      if (b.komisen !== a.komisen) return b.komisen - a.komisen;
      if (b.jualan !== a.jualan) return b.jualan - a.jualan;
      return b.views - a.views;
    })[0];

    // Pick hook with strongest sales conversion, falling back to highest views
    const topHook =
      topHooksBySales.find((h) => h.jualan > 0 || h.komisen > 0) ?? topHooksByViews[0];

    const topCategory = categoryProfits[0];

    const accountReason =
      topAccount.komisen > 0
        ? `${topAccount.nama} (${topAccount.platform}) menjana ${formatRM(topAccount.komisen)} daripada ${topAccount.videoCount} video (purata ${formatRM(topAccount.commissionPerVideo)}/video). Tambah kekerapan siaran di akaun ini.`
        : `${topAccount.nama} (${topAccount.platform}) paling aktif dengan purata ${formatNumber(topAccount.avgViews)} views setiap video. Teruskan siaran dan fokus produk berkadar klik tinggi.`;

    const hookReason =
      topHook.jualan > 0
        ? `Gaya hook "${topHook.hook}" menghasilkan ${formatNumber(topHook.jualan)} jualan dan ${formatNumber(topHook.views)} views. Ulang struktur hook ini untuk produk kategori ${topCategory?.kategori ?? 'utama'}.`
        : `Gaya hook "${topHook.hook}" menarik paling ramai penonton (${formatNumber(topHook.views)} views). Uji variasi hook ini dengan CTA troli yang lebih jelas.`;

    recommendation = {
      hasData: true,
      topAccount,
      topHook,
      topCategory,
      headline: `Fokus lebih pada ${topAccount.nama} dan ulang hook terbaik anda.`,
      accountReason,
      hookReason,
    };
  }

  return {
    totalVideos,
    totalViews,
    totalClicks,
    totalSales,
    totalCommission,
    avgViewsPerVideo,
    commissionByAccount,
    videosByDay,
    topHooksByViews,
    topHooksBySales,
    categoryProfits,
    recommendation,
  };
}
