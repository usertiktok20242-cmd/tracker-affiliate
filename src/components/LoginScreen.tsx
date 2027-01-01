import { useState } from 'react';
import { BarChart3, ArrowRight, Loader2 } from 'lucide-react';

interface LoginScreenProps {
  onSignIn: () => Promise<void>;
  errorMessage: string | null;
}

export function LoginScreen({ onSignIn, errorMessage }: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center">
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Tracker Affiliate
                </span>
              </div>

              <div className="space-y-3">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.15] [text-wrap:balance]">
                  Rekod video, komisen dan hook terbaik dalam satu tempat.
                </h1>
                <p className="text-[15px] text-slate-600 leading-relaxed max-w-md">
                  Pantau akaun TikTok, Shopee Video dan Threads dengan pantas dari telefon. Semua data disimpan peribadi ikut akaun Google anda.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {errorMessage && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {errorMessage}
                </div>
              )}

              <button
                type="button"
                onClick={handleClick}
                disabled={signingIn}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 cursor-pointer"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sedang log masuk...</span>
                  </>
                ) : (
                  <>
                    <span>Log masuk dengan Google</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span>4 skrin fokus</span>
                <span aria-hidden="true">·</span>
                <span>Sasaran RM166/minggu</span>
                <span aria-hidden="true">·</span>
                <span>RM662/bulan</span>
              </div>
            </div>
          </div>

          <div className="relative bg-slate-100 min-h-[240px] lg:min-h-[460px]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/login_workspace_banner_1798712549049.jpg"
                alt="Ruang kerja pencipta affiliate dengan telefon memaparkan carta komisen"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-slate-500">
                <BarChart3 className="w-12 h-12 text-emerald-600" />
                <span className="text-sm font-medium">Ruang Kerja Affiliate</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
