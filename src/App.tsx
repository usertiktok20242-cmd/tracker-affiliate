import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BarChart3,
  Loader2,
  LogOut,
  Users,
  Video,
  Wallet,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { auth, getFriendlyErrorMessage, googleProvider } from './services/firebase';
import {
  createAccount,
  deleteAccount,
  subscribeAccounts,
  updateAccount,
} from './services/accountService';
import {
  createVideo,
  deleteVideo,
  subscribeVideos,
  updateVideo,
} from './services/videoService';
import type {
  AffiliateAccount,
  AffiliateAccountInput,
  AppScreen,
  VideoRecord,
  VideoRecordInput,
} from './types/affiliate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { AccountsScreen } from './components/AccountsScreen';
import { VideoLogScreen } from './components/VideoLogScreen';
import { CommissionScreen } from './components/CommissionScreen';
import { AnalyticsScreen } from './components/AnalyticsScreen';

interface NavItem {
  id: AppScreen;
  label: string;
  shortLabel: string;
  icon: typeof Video;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'rekod', label: 'Rekod Video', shortLabel: 'Rekod', icon: Video },
  { id: 'akaun', label: 'Akaun', shortLabel: 'Akaun', icon: Users },
  { id: 'komisen', label: 'Komisen', shortLabel: 'Komisen', icon: Wallet },
  { id: 'analisis', label: 'Analisis', shortLabel: 'Analisis', icon: BarChart3 },
] as const;

interface ToastState {
  kind: 'success' | 'error';
  message: string;
}

function TrackerApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeScreen, setActiveScreen] = useState<AppScreen>('rekod');

  const [accounts, setAccounts] = useState<AffiliateAccount[]>([]);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setAccounts([]);
        setVideos([]);
        setDataLoading(false);
        setDataError(null);
      }
    });
    return unsubscribe;
  }, []);

  // Firestore live subscriptions scoped strictly to authenticated UID
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;

    setDataLoading(true);
    setDataError(null);

    let accountsLoaded = false;
    let videosLoaded = false;
    const markDone = () => {
      if (accountsLoaded && videosLoaded) setDataLoading(false);
    };

    const unsubAccounts = subscribeAccounts(
      uid,
      (items) => {
        setAccounts(items);
        accountsLoaded = true;
        markDone();
      },
      (err) => {
        setDataError(getFriendlyErrorMessage(err));
        accountsLoaded = true;
        markDone();
      }
    );

    const unsubVideos = subscribeVideos(
      uid,
      (items) => {
        setVideos(items);
        videosLoaded = true;
        markDone();
      },
      (err) => {
        setDataError(getFriendlyErrorMessage(err));
        videosLoaded = true;
        markDone();
      }
    );

    return () => {
      unsubAccounts();
      unsubVideos();
    };
  }, [authReady, uid]);

  const videoCountsByAccount = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of videos) {
      map.set(v.accountId, (map.get(v.accountId) ?? 0) + 1);
    }
    return map;
  }, [videos]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') return;
      if (code === 'auth/popup-blocked') {
        setAuthError('Tetingkap log masuk disekat oleh pelayar. Sila benarkan popup untuk log masuk.');
        return;
      }
      setAuthError(getFriendlyErrorMessage(error));
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveScreen('rekod');
    } catch (error) {
      showToast('error', getFriendlyErrorMessage(error));
    }
  };

  const handleCreateAccount = async (input: AffiliateAccountInput) => {
    if (!uid) return;
    await createAccount(uid, input);
    showToast('success', 'Akaun berjaya ditambah.');
  };

  const handleUpdateAccount = async (accountId: string, input: AffiliateAccountInput) => {
    if (!uid) return;
    await updateAccount(uid, accountId, input);
    showToast('success', 'Akaun berjaya dikemas kini.');
  };

  const handleDeleteAccount = async (accountId: string) => {
    if (!uid) return;
    await deleteAccount(uid, accountId);
    showToast('success', 'Akaun telah dipadam.');
  };

  const handleCreateVideo = async (input: VideoRecordInput) => {
    if (!uid) return;
    await createVideo(uid, input);
    showToast('success', 'Rekod video disimpan.');
  };

  const handleUpdateVideo = async (
    videoId: string,
    existingAccountId: string,
    input: VideoRecordInput
  ) => {
    if (!uid) return;
    await updateVideo(uid, videoId, existingAccountId, input);
    showToast('success', 'Rekod video dikemas kini.');
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!uid) return;
    await deleteVideo(uid, videoId);
    showToast('success', 'Rekod video dipadam.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onSignIn={handleSignIn} errorMessage={authError} />;
  }

  const displayName = user.displayName || user.email || 'Pengguna';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Tracker Affiliate
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center gap-2.5 px-1 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 bg-slate-200"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">{displayName}</p>
              {user.email && (
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Top Bar (<= 54px) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-4">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Tracker Affiliate
        </span>

        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Log keluar"
          className="inline-flex items-center gap-2 min-h-[40px] px-2.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover bg-slate-200"
            />
          ) : (
            <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[10px] font-semibold flex items-center justify-center">
              {initials}
            </span>
          )}
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5">
          {dataError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{dataError}</span>
            </div>
          )}

          {activeScreen === 'rekod' && (
            <VideoLogScreen
              accounts={accounts}
              videos={videos}
              loading={dataLoading}
              onCreate={handleCreateVideo}
              onUpdate={handleUpdateVideo}
              onDelete={handleDeleteVideo}
              onGoToAccounts={() => setActiveScreen('akaun')}
            />
          )}

          {activeScreen === 'akaun' && (
            <AccountsScreen
              accounts={accounts}
              videoCountsByAccount={videoCountsByAccount}
              loading={dataLoading}
              onCreate={handleCreateAccount}
              onUpdate={handleUpdateAccount}
              onDelete={handleDeleteAccount}
              onGoToVideos={() => setActiveScreen('rekod')}
            />
          )}

          {activeScreen === 'komisen' && (
            <CommissionScreen
              accounts={accounts}
              videos={videos}
              loading={dataLoading}
              onGoToVideos={() => setActiveScreen('rekod')}
            />
          )}

          {activeScreen === 'analisis' && (
            <AnalyticsScreen
              accounts={accounts}
              videos={videos}
              loading={dataLoading}
              onGoToVideos={() => setActiveScreen('rekod')}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom 4-Tab Bar (64px) */}
      <nav
        aria-label="Navigasi skrin"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveScreen(item.id);
                  window.scrollTo({ top: 0 });
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.8} />
                <span className={`text-[11px] leading-none whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg flex items-center gap-2 whitespace-nowrap"
        >
          {toast.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TrackerApp />
    </ErrorBoundary>
  );
}
