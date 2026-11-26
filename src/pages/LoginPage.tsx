import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { user, hasUsers, loading, login, registerFirstAdmin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [nip, setNip] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      navigate('/app', { replace: true });
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!loading) {
      setMode(hasUsers ? 'login' : 'register');
    }
  }, [loading, hasUsers]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setError('Konfirmasi password tidak cocok.');
        return;
      }
      if (password.length < 6) {
        setError('Password minimal 6 karakter.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerFirstAdmin({ name, email, password, nip });
      } else {
        await login(email, password);
      }
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-red-700 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Left Brand Architectural Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-5/12 flex-col justify-between bg-red-800 p-12 text-white">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-red-100 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>

          <div className="mt-14">
            <p className="text-xs font-semibold tracking-wide text-red-200">
              Sistem Informasi Presensi Terpadu
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-balance leading-tight">
              SMK Prima Unggul
            </h1>
            <p className="mt-4 text-base leading-relaxed text-red-100">
              Akses terpusat untuk absensi mandiri karyawan, pencatatan kehadiran siswa per kelas
              jurusan TKJ, DKV, AK, BC, MPLB, BD, serta rekapitulasi laporan harian sekolah.
            </p>
          </div>
        </div>

        <div className="border-t border-red-700 pt-6 text-sm text-red-100">
          <p className="font-semibold text-white">Ketentuan Akses Peran</p>
          <p className="mt-1 text-red-200 leading-relaxed">
            Pengguna pertama yang didaftarkan di sistem otomatis ditetapkan sebagai Admin utama.
            Penambahan akun Guru dan Tenaga Kependidikan selanjutnya dikelola melalui menu User
            Management.
          </p>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex w-full flex-col justify-center px-6 py-12 lg:w-7/12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-red-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>
            <p className="mt-4 text-xl font-extrabold text-slate-950">SMK Prima Unggul</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-8">
            {!hasUsers && (
              <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    mode === 'login'
                      ? 'bg-red-700 text-white'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  Masuk Akun
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    mode === 'register'
                      ? 'bg-red-700 text-white'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  Buat Admin Pertama
                </button>
              </div>
            )}

            {mode === 'register' ? (
              <div className="mb-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-red-700">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Aktivasi Sistem Awal · Peran Otomatis Admin</span>
                </div>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">
                  Buat Akun Admin Pertama
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Belum ada akun terdaftar. Akun pertama yang dibuat otomatis memiliki hak akses
                  penuh sebagai Administrator.
                </p>
              </div>
            ) : (
              <div className="mb-6">
                <p className="text-xs font-semibold text-red-700">Portal Pegawai & Pengajar</p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-950">
                  Masuk ke Sistem Absensi
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Gunakan email dan kata sandi akun Admin, Guru, atau Tenaga Kependidikan Anda.
                </p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label
                      htmlFor="register-name"
                      className="block text-sm font-semibold text-slate-700"
                    >
                      Nama Lengkap
                    </label>
                    <div className="relative mt-1.5">
                      <UserIcon
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="register-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Drs. Ahmad Suryadi, M.Pd."
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-nip"
                      className="block text-sm font-semibold text-slate-700"
                    >
                      NIP / NUPTK (Opsional)
                    </label>
                    <input
                      id="register-nip"
                      type="text"
                      value={nip}
                      onChange={(e) => setNip(e.target.value)}
                      placeholder="198501012010011001"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-semibold text-slate-700">
                  Alamat Email
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@smkprimaunggul.sch.id"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="register-confirm"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Konfirmasi Kata Sandi
                  </label>
                  <input
                    id="register-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? 'Memproses...'
                  : mode === 'register'
                    ? 'Daftarkan Admin & Masuk'
                    : 'Masuk ke Aplikasi'}
              </button>
            </form>

            {!hasUsers && (
              <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                {mode === 'register' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className="font-semibold text-red-700 hover:underline"
                  >
                    Sudah buat akun di Supabase Auth? Masuk di sini
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    className="font-semibold text-red-700 hover:underline"
                  >
                    Belum ada Admin? Buat akun Admin pertama
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
