import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Lightbulb } from 'lucide-react';
import type { AffiliateAccount, VideoRecord } from '../types/affiliate';
import { computeAnalyticsSummary, formatNumber, formatRM } from '../utils/analytics';

interface AnalyticsScreenProps {
  accounts: AffiliateAccount[];
  videos: VideoRecord[];
  loading: boolean;
  onGoToVideos: () => void;
}

type HookMetric = 'views' | 'jualan';

export function AnalyticsScreen({
  accounts,
  videos,
  loading,
  onGoToVideos,
}: AnalyticsScreenProps) {
  const [hookMetric, setHookMetric] = useState<HookMetric>('views');

  const analytics = useMemo(
    () => computeAnalyticsSummary(videos, accounts),
    [videos, accounts]
  );

  const activeHooks =
    hookMetric === 'views' ? analytics.topHooksByViews : analytics.topHooksBySales;

  const maxCategoryValue = useMemo(() => {
    const maxKomisen = Math.max(0, ...analytics.categoryProfits.map((c) => c.komisen));
    if (maxKomisen > 0) return maxKomisen;
    return Math.max(1, ...analytics.categoryProfits.map((c) => c.views));
  }, [analytics.categoryProfits]);

  const useKomisenForCategory = analytics.totalCommission > 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Analisis
        </h1>
        <p className="text-sm text-slate-600">
          Lihat akaun, hari siaran, hook dan kategori produk yang paling memberi hasil.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        </div>
      ) : videos.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">Belum cukup data untuk analisis</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Rekod sekurang-kurangnya satu video untuk melihat carta komisen, 5 hook terbaik dan cadangan fokus.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToVideos}
            className="inline-flex items-center justify-center min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Rekod Video Pertama
          </button>
        </div>
      ) : (
        <>
          {/* Cadangan Card (Rule-based from real user data, no AI) */}
          <section className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800">
              <Lightbulb className="w-4 h-4 shrink-0" />
              <h2 className="text-sm font-semibold">Cadangan Fokus</h2>
            </div>

            <p className="font-display text-lg font-bold text-slate-900 leading-snug">
              {analytics.recommendation.headline}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-emerald-900">Akaun patut ditekan</p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {analytics.recommendation.accountReason}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-emerald-900">Hook patut diulang</p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {analytics.recommendation.hookReason}
                </p>
              </div>
            </div>
          </section>

          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500">Purata views / video</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatNumber(analytics.avgViewsPerVideo)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500">Jumlah video</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatNumber(analytics.totalVideos)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500">Jumlah jualan</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatNumber(analytics.totalSales)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500">Jumlah komisen</p>
              <p className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                {formatRM(analytics.totalCommission)}
              </p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Komisen ikut akaun</h2>
                <p className="text-xs text-slate-500">Jumlah komisen terkumpul (RM)</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.commissionByAccount}
                    margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="nama"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                      interval={0}
                      tickFormatter={(val: string) =>
                        val.length > 12 ? `${val.slice(0, 11)}…` : val
                      }
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                      tickFormatter={(val: number) => `RM${val}`}
                    />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [formatRM(Number(value)), 'Komisen']}
                    />
                    <Bar dataKey="komisen" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Video ikut hari</h2>
                <p className="text-xs text-slate-500">Bilangan video direkod dalam 10 hari terkini</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.videosByDay}
                    margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      width={28}
                    />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${Number(value)} video`, 'Jumlah']}
                    />
                    <Bar dataKey="bilangan" fill="#0f172a" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Hooks & Categories Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-900">5 Hook Terbaik</h2>
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setHookMetric('views')}
                    className={`min-h-[32px] px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      hookMetric === 'views'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Views
                  </button>
                  <button
                    type="button"
                    onClick={() => setHookMetric('jualan')}
                    className={`min-h-[32px] px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      hookMetric === 'jualan'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Jualan
                  </button>
                </div>
              </div>

              <ol className="divide-y divide-slate-100">
                {activeHooks.map((item, idx) => (
                  <li key={`${item.hook}-${idx}`} className="px-5 py-4 flex items-start gap-3.5">
                    <span className="font-mono text-xs font-semibold text-slate-400 pt-0.5 tabular-nums w-5 shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium text-slate-900 leading-snug">
                        “{item.hook}”
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.produk} · {item.accountName} · {item.uses} video
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {hookMetric === 'views'
                          ? formatNumber(item.views)
                          : formatNumber(item.jualan)}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {hookMetric === 'views'
                          ? `${formatNumber(item.jualan)} jualan`
                          : `${formatNumber(item.views)} views`}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-base font-semibold text-slate-900">
                  Kategori Produk Paling Untung
                </h2>
              </div>
              <ul className="divide-y divide-slate-100">
                {analytics.categoryProfits.map((cat) => {
                  const metricValue = useKomisenForCategory ? cat.komisen : cat.views;
                  const pct = Math.max(
                    4,
                    Math.round((metricValue / maxCategoryValue) * 100)
                  );
                  return (
                    <li key={cat.kategori} className="px-5 py-4 space-y-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {cat.kategori}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {cat.videoCount} video · {formatNumber(cat.jualan)} jualan
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums shrink-0">
                          {formatRM(cat.komisen)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-slate-900 transition-all duration-300"
                          style={{ width: `${metricValue > 0 ? pct : 0}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
