import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Users, X, Check } from 'lucide-react';
import {
  FIELD_LIMITS,
  PLATFORMS,
  type AffiliateAccount,
  type AffiliateAccountInput,
  type Platform,
} from '../types/affiliate';

interface AccountsScreenProps {
  accounts: AffiliateAccount[];
  videoCountsByAccount: Map<string, number>;
  loading: boolean;
  onCreate: (input: AffiliateAccountInput) => Promise<void>;
  onUpdate: (accountId: string, input: AffiliateAccountInput) => Promise<void>;
  onDelete: (accountId: string) => Promise<void>;
  onGoToVideos: () => void;
}

export function AccountsScreen({
  accounts,
  videoCountsByAccount,
  loading,
  onCreate,
  onUpdate,
  onDelete,
  onGoToVideos,
}: AccountsScreenProps) {
  const [nama, setNama] = useState('');
  const [platform, setPlatform] = useState<Platform>('TikTok');
  const [niche, setNiche] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setNama('');
    setPlatform('TikTok');
    setNiche('');
    setEditingId(null);
    setFormError(null);
  };

  const handleEdit = (account: AffiliateAccount) => {
    setEditingId(account.id);
    setNama(account.nama);
    setPlatform(account.platform);
    setNiche(account.niche);
    setConfirmDeleteId(null);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!nama.trim()) {
      setFormError('Sila masukkan nama akaun affiliate.');
      return;
    }
    if (!niche.trim()) {
      setFormError('Sila masukkan niche produk utama.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: AffiliateAccountInput = {
        nama: nama.trim(),
        platform,
        niche: niche.trim(),
      };
      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onCreate(payload);
      }
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan akaun.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (accountId: string) => {
    setSubmitting(true);
    try {
      await onDelete(accountId);
      if (editingId === accountId) resetForm();
      setConfirmDeleteId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memadam akaun.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Akaun Affiliate
        </h1>
        <p className="text-sm text-slate-600">
          Urus senarai akaun TikTok, Shopee Video dan Threads anda.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? 'Sunting Akaun' : 'Tambah Akaun Baharu'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal</span>
              </button>
            )}
          </div>

          {formError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="acc-nama" className="block text-sm font-medium text-slate-700">
              Nama akaun
            </label>
            <input
              id="acc-nama"
              type="text"
              value={nama}
              maxLength={FIELD_LIMITS.accountNameMax}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: @reviewwangi.my"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700">Platform</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {PLATFORMS.map((p) => {
                const active = platform === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="acc-niche" className="block text-sm font-medium text-slate-700">
              Niche produk
            </label>
            <input
              id="acc-niche"
              type="text"
              value={niche}
              maxLength={FIELD_LIMITS.nicheMax}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Contoh: Minyak wangi & penjagaan diri"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
          >
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>
              {submitting
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan Perubahan'
                  : 'Tambah Akaun'}
            </span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Senarai Akaun ({accounts.length})
            </h2>
            {accounts.length > 0 && (
              <button
                type="button"
                onClick={onGoToVideos}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
              >
                Pergi ke Rekod Video
              </button>
            )}
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : accounts.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">Belum ada akaun affiliate</p>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Tambah akaun pertama anda di sebelah untuk mula merekod prestasi video dan komisen.
                </p>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {accounts.map((acc) => {
                const videoCount = videoCountsByAccount.get(acc.id) ?? 0;
                const isConfirming = confirmDeleteId === acc.id;
                return (
                  <li key={acc.id} className="px-5 py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-semibold text-slate-900 truncate">{acc.nama}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{acc.platform}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{acc.niche}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{videoCount} video</span>
                      </div>
                    </div>

                    {isConfirming ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDelete(acc.id)}
                          disabled={submitting}
                          className="min-h-[38px] px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                        >
                          Padam
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[38px] px-2.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEdit(acc)}
                          aria-label={`Sunting ${acc.nama}`}
                          className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(acc.id)}
                          aria-label={`Padam ${acc.nama}`}
                          className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
