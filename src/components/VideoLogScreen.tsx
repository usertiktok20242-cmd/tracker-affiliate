import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2, Video, X, ArrowRight } from 'lucide-react';
import {
  FIELD_LIMITS,
  PRODUCT_CATEGORIES,
  type AffiliateAccount,
  type ProductCategory,
  type VideoRecord,
  type VideoRecordInput,
} from '../types/affiliate';
import {
  formatNumber,
  formatRM,
  formatShortDateMY,
  getTodayISO,
  resolveAccountLabel,
} from '../utils/analytics';

interface VideoLogScreenProps {
  accounts: AffiliateAccount[];
  videos: VideoRecord[];
  loading: boolean;
  onCreate: (input: VideoRecordInput) => Promise<void>;
  onUpdate: (videoId: string, existingAccountId: string, input: VideoRecordInput) => Promise<void>;
  onDelete: (videoId: string) => Promise<void>;
  onGoToAccounts: () => void;
}

interface EditDraft {
  id: string;
  existingAccountId: string;
  accountId: string;
  tarikh: string;
  produk: string;
  kategori: ProductCategory;
  hook: string;
  views: string;
  klik: string;
  jualan: string;
  komisen: string;
}

function parseNonNegIntInput(raw: string): number {
  const n = Number(raw);
  if (!raw.trim() || !Number.isFinite(n) || n < 0) return 0;
  return Math.round(n);
}

function parseNonNegCurrencyInput(raw: string): number {
  const n = Number(raw);
  if (!raw.trim() || !Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100) / 100;
}

export function VideoLogScreen({
  accounts,
  videos,
  loading,
  onCreate,
  onUpdate,
  onDelete,
  onGoToAccounts,
}: VideoLogScreenProps) {
  const accountsMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  // Quick add form state
  const [tarikh, setTarikh] = useState(getTodayISO);
  const [accountId, setAccountId] = useState('');
  const [produk, setProduk] = useState('');
  const [kategori, setKategori] = useState<ProductCategory>('Minyak wangi');
  const [hook, setHook] = useState('');
  const [views, setViews] = useState('');
  const [klik, setKlik] = useState('');
  const [jualan, setJualan] = useState('');
  const [komisen, setKomisen] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Filter for recent list
  const [filterAccountId, setFilterAccountId] = useState('semua');

  // Edit bottom sheet / modal
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Auto-select first account when accounts load
  useEffect(() => {
    if (accounts.length > 0 && !accounts.some((a) => a.id === accountId)) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  const filteredVideos = useMemo(() => {
    if (filterAccountId === 'semua') return videos;
    return videos.filter((v) => v.accountId === filterAccountId);
  }, [videos, filterAccountId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const selectedAccount = accountsMap.get(accountId);
    if (!selectedAccount) {
      setFormError('Sila pilih akaun affiliate terlebih dahulu.');
      return;
    }
    if (!produk.trim()) {
      setFormError('Sila masukkan nama produk.');
      return;
    }
    if (!hook.trim()) {
      setFormError('Sila masukkan ayat hook yang digunakan.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        accountId: selectedAccount.id,
        accountName: selectedAccount.nama,
        platform: selectedAccount.platform,
        tarikh,
        produk: produk.trim(),
        kategori,
        hook: hook.trim(),
        views: parseNonNegIntInput(views),
        klik: parseNonNegIntInput(klik),
        jualan: parseNonNegIntInput(jualan),
        komisen: parseNonNegCurrencyInput(komisen),
      });

      // Keep date, account & category sticky for ultra-fast batch logging on phone
      setProduk('');
      setHook('');
      setViews('');
      setKlik('');
      setJualan('');
      setKomisen('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan rekod video.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (video: VideoRecord) => {
    setEditError(null);
    setConfirmDelete(false);
    setEditDraft({
      id: video.id,
      existingAccountId: video.accountId,
      accountId: video.accountId,
      tarikh: video.tarikh,
      produk: video.produk,
      kategori: video.kategori,
      hook: video.hook,
      views: String(video.views),
      klik: String(video.klik),
      jualan: String(video.jualan),
      komisen: String(video.komisen),
    });
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editDraft) return;
    setEditError(null);

    const targetVideo = videos.find((v) => v.id === editDraft.id);
    if (!targetVideo) return;

    const chosenAccount = accountsMap.get(editDraft.accountId);
    const resolvedName = chosenAccount ? chosenAccount.nama : targetVideo.accountName;
    const resolvedPlatform = chosenAccount ? chosenAccount.platform : targetVideo.platform;

    if (!editDraft.produk.trim()) {
      setEditError('Nama produk tidak boleh kosong.');
      return;
    }
    if (!editDraft.hook.trim()) {
      setEditError('Ayat hook tidak boleh kosong.');
      return;
    }

    setEditSaving(true);
    try {
      await onUpdate(editDraft.id, editDraft.existingAccountId, {
        accountId: editDraft.accountId,
        accountName: resolvedName,
        platform: resolvedPlatform,
        tarikh: editDraft.tarikh,
        produk: editDraft.produk.trim(),
        kategori: editDraft.kategori,
        hook: editDraft.hook.trim(),
        views: parseNonNegIntInput(editDraft.views),
        klik: parseNonNegIntInput(editDraft.klik),
        jualan: parseNonNegIntInput(editDraft.jualan),
        komisen: parseNonNegCurrencyInput(editDraft.komisen),
      });
      setEditDraft(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Gagal mengemas kini rekod.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteEdit = async () => {
    if (!editDraft) return;
    setEditSaving(true);
    try {
      await onDelete(editDraft.id);
      setEditDraft(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Gagal memadam rekod.');
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Rekod Video
        </h1>
        <p className="text-sm text-slate-600">
          Isi pantas selepas muat naik video. Views, klik, jualan dan komisen boleh dikemas kini kemudian.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          {!loading && accounts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                <Plus className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">
                  Tambah akaun affiliate dahulu
                </h2>
                <p className="text-sm text-slate-600">
                  Setiap rekod video perlu dikaitkan dengan satu akaun TikTok, Shopee Video atau Threads.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToAccounts}
                className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Buka Skrin Akaun</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">Tambah Rekod Baharu</h2>

              {formError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="vid-tarikh" className="block text-xs font-medium text-slate-700">
                    Tarikh
                  </label>
                  <input
                    id="vid-tarikh"
                    type="date"
                    required
                    value={tarikh}
                    onChange={(e) => setTarikh(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="vid-akaun" className="block text-xs font-medium text-slate-700">
                    Akaun
                  </label>
                  <select
                    id="vid-akaun"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.nama} ({acc.platform})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="vid-produk" className="block text-xs font-medium text-slate-700">
                    Produk
                  </label>
                  <input
                    id="vid-produk"
                    type="text"
                    value={produk}
                    maxLength={FIELD_LIMITS.productMax}
                    onChange={(e) => setProduk(e.target.value)}
                    placeholder="Contoh: Perfume Oud 30ml"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="vid-kategori" className="block text-xs font-medium text-slate-700">
                    Kategori
                  </label>
                  <select
                    id="vid-kategori"
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value as ProductCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="vid-hook" className="block text-xs font-medium text-slate-700">
                  Ayat hook
                </label>
                <textarea
                  id="vid-hook"
                  rows={2}
                  value={hook}
                  maxLength={FIELD_LIMITS.hookMax}
                  onChange={(e) => setHook(e.target.value)}
                  placeholder="Contoh: Jangan beli minyak wangi mahal sebelum bau yang ini..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 resize-none"
                />
              </div>

              <div className="pt-1 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">
                    Metrik prestasi (pilihan)
                  </span>
                  <span className="text-xs text-slate-400">Boleh isi kemudian</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="vid-views" className="block text-xs font-medium text-slate-700">
                      Views
                    </label>
                    <input
                      id="vid-views"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={views}
                      onChange={(e) => setViews(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 tabular-nums font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="vid-klik" className="block text-xs font-medium text-slate-700">
                      Klik / Troli
                    </label>
                    <input
                      id="vid-klik"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={klik}
                      onChange={(e) => setKlik(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 tabular-nums font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="vid-jualan" className="block text-xs font-medium text-slate-700">
                      Bilangan jualan
                    </label>
                    <input
                      id="vid-jualan"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={jualan}
                      onChange={(e) => setJualan(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 tabular-nums font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="vid-komisen" className="block text-xs font-medium text-slate-700">
                      Komisen (RM)
                    </label>
                    <input
                      id="vid-komisen"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={komisen}
                      onChange={(e) => setKomisen(e.target.value)}
                      placeholder="0.00"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 tabular-nums font-mono"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || accounts.length === 0}
                className="w-full min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? 'Menyimpan...' : 'Simpan Rekod Video'}</span>
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Rekod Terkini ({filteredVideos.length})
            </h2>

            {accounts.length > 1 && (
              <select
                aria-label="Tapis ikut akaun"
                value={filterAccountId}
                onChange={(e) => setFilterAccountId(e.target.value)}
                className="min-h-[36px] px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:border-emerald-600"
              >
                <option value="semua">Semua akaun</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.nama}
                  </option>
                ))}
              </select>
            )}
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : filteredVideos.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Video className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">Belum ada rekod video</p>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Isi borang untuk mula merekod prestasi setiap video dan memantau komisen anda.
                </p>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredVideos.map((v) => {
                const acc = resolveAccountLabel(v, accountsMap);
                return (
                  <li key={v.id} className="px-5 py-4 space-y-2.5 hover:bg-slate-50/70 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {v.produk}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">{acc.nama}</span>
                          <span aria-hidden="true">·</span>
                          <span>{acc.platform}</span>
                          <span aria-hidden="true">·</span>
                          <span>{v.kategori}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatShortDateMY(v.tarikh)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Sunting</span>
                      </button>
                    </div>

                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      “{v.hook}”
                    </p>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-0.5 text-xs">
                      <div>
                        <span className="text-slate-500">Views </span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums">
                          {formatNumber(v.views)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Klik </span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums">
                          {formatNumber(v.klik)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Jualan </span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums">
                          {formatNumber(v.jualan)}
                        </span>
                      </div>
                      <div className="ml-auto">
                        <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                          {formatRM(v.komisen)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Edit Bottom Sheet / Modal */}
      {editDraft && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-video-title"
          onClick={() => !editSaving && setEditDraft(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto sm:hidden" />

            <div className="flex items-center justify-between gap-2">
              <h2 id="edit-video-title" className="text-base font-semibold text-slate-900">
                Kemas Kini Rekod Video
              </h2>
              <button
                type="button"
                onClick={() => setEditDraft(null)}
                aria-label="Tutup"
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              {/* Highlighted metrics first for super fast mobile updating */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <span className="block text-xs font-semibold text-slate-700">
                  Kemas kini prestasi
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="edit-views" className="block text-xs text-slate-600">
                      Views
                    </label>
                    <input
                      id="edit-views"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={editDraft.views}
                      onChange={(e) => setEditDraft({ ...editDraft, views: e.target.value })}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="edit-klik" className="block text-xs text-slate-600">
                      Klik / Troli
                    </label>
                    <input
                      id="edit-klik"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={editDraft.klik}
                      onChange={(e) => setEditDraft({ ...editDraft, klik: e.target.value })}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="edit-jualan" className="block text-xs text-slate-600">
                      Bilangan jualan
                    </label>
                    <input
                      id="edit-jualan"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={editDraft.jualan}
                      onChange={(e) => setEditDraft({ ...editDraft, jualan: e.target.value })}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="edit-komisen" className="block text-xs text-slate-600">
                      Komisen (RM)
                    </label>
                    <input
                      id="edit-komisen"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={editDraft.komisen}
                      onChange={(e) => setEditDraft({ ...editDraft, komisen: e.target.value })}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="edit-tarikh" className="block text-xs font-medium text-slate-700">
                    Tarikh
                  </label>
                  <input
                    id="edit-tarikh"
                    type="date"
                    value={editDraft.tarikh}
                    onChange={(e) => setEditDraft({ ...editDraft, tarikh: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="edit-kategori" className="block text-xs font-medium text-slate-700">
                    Kategori
                  </label>
                  <select
                    id="edit-kategori"
                    value={editDraft.kategori}
                    onChange={(e) =>
                      setEditDraft({ ...editDraft, kategori: e.target.value as ProductCategory })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-produk" className="block text-xs font-medium text-slate-700">
                  Produk
                </label>
                <input
                  id="edit-produk"
                  type="text"
                  maxLength={FIELD_LIMITS.productMax}
                  value={editDraft.produk}
                  onChange={(e) => setEditDraft({ ...editDraft, produk: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-hook" className="block text-xs font-medium text-slate-700">
                  Ayat hook
                </label>
                <textarea
                  id="edit-hook"
                  rows={2}
                  maxLength={FIELD_LIMITS.hookMax}
                  value={editDraft.hook}
                  onChange={(e) => setEditDraft({ ...editDraft, hook: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 resize-none"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 pb-safe">
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDeleteEdit}
                      disabled={editSaving}
                      className="min-h-[44px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Sahkan Padam
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Padam</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={editSaving}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editSaving ? 'Menyimpan...' : 'Simpan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
