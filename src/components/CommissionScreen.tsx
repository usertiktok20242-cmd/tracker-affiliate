import { useMemo, useState } from 'react';
import { Wallet, CheckCircle2 } from 'lucide-react';
import type { AffiliateAccount, VideoRecord } from '../types/affiliate';
import { computeCommissionSummary, formatNumber, formatRM } from '../utils/analytics';

interface CommissionScreenProps {
  accounts: AffiliateAccount[];
  videos: VideoRecord[];
  loading: boolean;
  onGoToVideos: () => void;
}

type PeriodTab = 'minggu' | 'bulan';

export function CommissionScreen({
  accounts,
  videos,
  loading,
  onGoToVideos,
}: CommissionScreenProps) {
  const [period, setPeriod] = useState<PeriodTab>('minggu');

  const summary = useMemo(
    () => computeCommissionSummary(videos, accounts),
    [videos, accounts]
  );

  const activePlatformRows =
    period === 'minggu' ? summary.weekByPlatform : summary.monthByPlatform;
  const activeHistory =
    period === 'minggu' ? summary.recentWeeks : summary.recentMonths;
  const activePeriodLabel =
    period === 'minggu' ? summary.weekRange.label : summary.monthRange.label;
  const activeTotal = period === 'minggu' ? summary.weekTotal : summary.monthTotal;
  const activeTarget = period === 'minggu' ? summary.weekTarget : summary.monthTarget;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Komisen
        </h1>
        <p className="text-sm text-slate-600">
          Dikira automatik daripada semua rekod video anda mengikut minggu, bulan dan platform.
        </p>
      </div>

      {/* Target Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-slate-600">Minggu ini</p>
              <p className="text-xs text-slate-500 tabular-nums">{summary.weekRange.label}</p>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
              {summary.weekPercent}%
            </span>
          </div>

          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatRM(summary.weekTotal)}
            </span>
            <span className="text-sm text-slate-500 tabular-nums">
              / sasaran {formatRM(summary.weekTarget)}
            </span>
          </div>

          <div className="space-y-2">
            <div
              className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden"
              role="progressbar"
              aria-valuenow={summary.weekPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Kemajuan sasaran komisen mingguan"
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${summary.weekPercent}%` }}
              />
            </div>

            {summary.weekRemaining === 0 ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Sasaran mingguan tercapai (lebih {formatRM(summary.weekTotal - summary.weekTarget)})
                </span>
              </p>
            ) : (
              <p className="text-xs text-slate-600 tabular-nums">
                Perlu lagi <span className="font-semibold text-slate-900">{formatRM(summary.weekRemaining)}</span> untuk capai sasaran minggu ini.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-slate-600">Bulan ini</p>
              <p className="text-xs text-slate-500 tabular-nums">{summary.monthRange.label}</p>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
              {summary.monthPercent}%
            </span>
          </div>

          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatRM(summary.monthTotal)}
            </span>
            <span className="text-sm text-slate-500 tabular-nums">
              / sasaran {formatRM(summary.monthTarget)}
            </span>
          </div>

          <div className="space-y-2">
            <div
              className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden"
              role="progressbar"
              aria-valuenow={summary.monthPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Kemajuan sasaran komisen bulanan"
            >
              <div
                className="h-full rounded-full bg-slate-900 transition-all duration-300"
                style={{ width: `${summary.monthPercent}%` }}
              />
            </div>

            {summary.monthRemaining === 0 ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Sasaran bulanan tercapai (lebih {formatRM(summary.monthTotal - summary.monthTarget)})
                </span>
              </p>
            ) : (
              <p className="text-xs text-slate-600 tabular-nums">
                Perlu lagi <span className="font-semibold text-slate-900">{formatRM(summary.monthRemaining)}</span> untuk capai sasaran bulan ini.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Period Toggle */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setPeriod('minggu')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              period === 'minggu'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mingguan
          </button>
          <button
            type="button"
            onClick={() => setPeriod('bulan')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              period === 'bulan'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bulanan
          </button>
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          Tempoh aktif: {activePeriodLabel}
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-56 rounded-2xl bg-slate-100 animate-pulse" />
          <div className="h-56 rounded-2xl bg-slate-100 animate-pulse" />
        </div>
      ) : videos.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">Belum ada data komisen</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Apabila anda merekod video dan nilai komisen, jumlah mingguan dan bulanan akan dikira secara automatik di sini.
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Breakdown by Platform */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                Pecahan Ikut Platform ({period === 'minggu' ? 'Minggu Ini' : 'Bulan Ini'})
              </h2>
            </div>
            <ul className="divide-y divide-slate-100">
              {activePlatformRows.map((row) => {
                const share = activeTotal > 0 ? Math.round((row.komisen / activeTotal) * 100) : 0;
                return (
                  <li key={row.platform} className="px-5 py-4 space-y-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900">{row.platform}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {row.videoCount} video · {formatNumber(row.jualan)} jualan · {formatNumber(row.views)} views
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {formatRM(row.komisen)}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">{share}%</p>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* History Table */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                Sejarah {period === 'minggu' ? 'Mingguan' : 'Bulanan'}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Tempoh</th>
                    <th className="py-3 px-3 text-right">Video</th>
                    <th className="py-3 px-5 text-right">Komisen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activeHistory.map((item) => {
                    const hitTarget = item.total >= activeTarget;
                    return (
                      <tr key={period === 'minggu' ? (item as { start: string }).start : (item as { key: string }).key}>
                        <td className="py-3.5 px-5 text-slate-900 font-medium whitespace-nowrap">
                          {item.label}
                        </td>
                        <td className="py-3.5 px-3 text-right text-slate-600 font-mono text-xs tabular-nums">
                          {item.videos}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              hitTarget ? 'text-emerald-700' : 'text-slate-900'
                            }`}
                          >
                            {formatRM(item.total)}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {hitTarget ? 'Capai sasaran' : `${Math.round((item.total / activeTarget) * 100)}% sasaran`}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
