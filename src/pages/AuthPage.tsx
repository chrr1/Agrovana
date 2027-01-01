import { useState, type FormEvent } from 'react';
import { Sprout, LogIn, Eye, Sparkles, MailCheck, RefreshCw } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthPageProps {
  onLoginSuccess: (user: { name: string; email: string; isDemo: boolean }) => void;
  onOpenPreview: () => void;
}

export function AuthPage({ onLoginSuccess, onOpenPreview }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setNeedsEmailConfirm(false);
    setLoading(true);

    try {
      if (isSupabaseConfigured && supabase) {
        if (mode === 'register') {
          const { data, error: signUpErr } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: { full_name: fullName },
              emailRedirectTo: window.location.origin,
            },
          });
          if (signUpErr) throw signUpErr;

          if (data.session && data.user) {
            onLoginSuccess({
              name: fullName || email.split('@')[0],
              email,
              isDemo: false,
            });
          } else if (data.user) {
            setNeedsEmailConfirm(true);
            setInfoMessage(
              `Link konfirmasi telah dikirim ke ${email}. Silakan klik link tersebut di kotak masuk/spam Anda, lalu masuk kembali.`
            );
            setMode('login');
          }
        } else {
          const { data, error: signInErr } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (signInErr) {
            if (signInErr.message.toLowerCase().includes('email not confirmed')) {
              setNeedsEmailConfirm(true);
              setError(
                `Email ${email} belum dikonfirmasi. Silakan klik link konfirmasi di email Anda atau kirim ulang link di bawah.`
              );
              return;
            }
            throw signInErr;
          }
          const displayName =
            (data.user?.user_metadata?.full_name as string | undefined) ||
            email.split('@')[0];
          onLoginSuccess({ name: displayName, email, isDemo: false });
        }
      } else {
        onLoginSuccess({
          name: fullName || email.split('@')[0] || 'Petani Agrovana',
          email: email || 'petani@agrovana.id',
          isDemo: false,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autentikasi gagal. Periksa kembali data Anda.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!supabase || !email || loading) return;
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: window.location.origin },
      });
      if (resendErr) throw resendErr;
      setInfoMessage(`Link konfirmasi baru telah dikirim ke ${email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim ulang link konfirmasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    onLoginSuccess({
      name: 'Budi Santoso (Demo)',
      email: import.meta.env.VITE_DEMO_EMAIL || 'demo@agrovana.id',
      isDemo: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#f5f6f7] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-[#e0e8f0] p-7 space-y-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#16a34a] text-white flex items-center justify-center">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#101318]">
                <span className="text-[#16a34a]">Agro</span>vana
              </h1>
              <p className="text-[11px] text-[#64758c]">Adaptive Rice Farming AI Agent</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPreview}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16a34a] hover:underline"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Publik</span>
          </button>
        </div>

        <div className="flex rounded-lg bg-[#f5f6f7] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setInfoMessage('');
            }}
            className={`flex-1 py-2 rounded-md transition-colors ${
              mode === 'login' ? 'bg-white text-[#101318] shadow-xs' : 'text-[#64758c]'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setInfoMessage('');
              setNeedsEmailConfirm(false);
            }}
            className={`flex-1 py-2 rounded-md transition-colors ${
              mode === 'register' ? 'bg-white text-[#101318] shadow-xs' : 'text-[#64758c]'
            }`}
          >
            Daftar Akun
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full h-10 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#101318] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full h-10 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#101318] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full h-10 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
            />
          </div>

          {infoMessage && (
            <div className="text-xs text-[#1e293b] bg-[#f8fafc] border border-[#e2e8f0] border-l-4 border-l-[#16a34a] rounded-lg p-2.5 flex items-start gap-2">
              <MailCheck className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
              {error}
            </p>
          )}

          {needsEmailConfirm && email && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={loading}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16a34a] hover:underline disabled:opacity-60"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Kirim Ulang Link Konfirmasi</span>
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 bg-[#16a34a] text-white text-sm font-medium rounded-lg hover:bg-[#15803d] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Daftar Sekarang'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#e0e8f0] space-y-2.5">
          <button
            type="button"
            onClick={handleDemoLogin}
            className="w-full h-10 bg-white text-[#111827] border border-[#cbd5e1] text-xs font-semibold rounded-lg hover:bg-[#f8fafc] hover:border-[#16a34a] transition-colors inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#16a34a]" />
            <span>Masuk Instan dengan Akun Demo (Untuk Juri)</span>
          </button>
          <p className="text-[11px] text-center text-[#64758c]">
            Akun demo berisi data simulasi lahan 0,5 ha, jadwal tanam, dan anggaran Rp5.000.000.
          </p>
        </div>
      </div>
    </div>
  );
}
