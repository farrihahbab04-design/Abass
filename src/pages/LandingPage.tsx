import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SMK_MAJORS } from '../shared/types';

type FieldFilter =
  | 'Semua Program'
  | 'Teknologi Informasi & Komunikasi'
  | 'Seni & Ekonomi Kreatif'
  | 'Bisnis & Manajemen';

const FILTER_OPTIONS: FieldFilter[] = [
  'Semua Program',
  'Teknologi Informasi & Komunikasi',
  'Seni & Ekonomi Kreatif',
  'Bisnis & Manajemen',
];

export default function LandingPage() {
  const { user } = useAuth();
  const [selectedField, setSelectedField] = useState<FieldFilter>('Semua Program');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [labImgFailed, setLabImgFailed] = useState(false);
  const [studioImgFailed, setStudioImgFailed] = useState(false);

  const visibleMajors =
    selectedField === 'Semua Program'
      ? SMK_MAJORS
      : SMK_MAJORS.filter((m) => m.field === selectedField);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <Link
            to="/"
            className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            SMK Prima Unggul
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#profil"
              className="hover:text-red-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Profil Sekolah
            </a>
            <a
              href="#jurusan"
              className="hover:text-red-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Program Keahlian
            </a>
            <a
              href="#alur"
              className="hover:text-red-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sistem Absensi
            </a>
            <a
              href="#kontak"
              className="hover:text-red-700 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Kontak
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              to={user ? '/app' : '/login'}
              className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0"
            >
              <span>{user ? 'Buka Aplikasi' : 'Masuk Portal'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Split Section */}
        <section id="profil" className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-14 lg:py-20">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-6">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-red-700">
                    Sekolah Menengah Kejuruan Terakreditasi A
                  </p>
                  <h1
                    className="mt-4 font-extrabold tracking-tight text-slate-950 text-balance leading-[1.08]"
                    style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)' }}
                  >
                    Pendidikan Vokasi Terpadu dan Presensi Digital SMK Prima Unggul
                  </h1>
                  <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600">
                    SMK Prima Unggul mempersiapkan lulusan siap kerja dan berdaya saing industri
                    melalui 3 bidang keahlian utama yang menaungi enam kompetensi unggulan: TKJ,
                    DKV, AK, BC, MPLB, dan BD. Seluruh aktivitas kehadiran siswa serta tenaga
                    pendidik tercatat rapi dalam satu sistem terintegrasi.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to={user ? '/app' : '/login'}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0"
                  >
                    <span>{user ? 'Masuk ke Workspace' : 'Login Sistem Absensi'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href="#jurusan"
                    className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-red-700 hover:text-red-700 whitespace-nowrap shrink-0"
                  >
                    Lihat 6 Program Keahlian
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:h-96 lg:h-full lg:min-h-[380px]">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_smk_campus_1795138583866.jpg"
                      alt="Gedung utama kampus SMK Prima Unggul dengan arsitektur modern bernuansa merah dan putih"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-red-50 via-white to-slate-100 p-8 text-center">
                      <GraduationCap className="h-12 w-12 text-red-700" aria-hidden="true" />
                      <p className="mt-3 text-base font-bold text-slate-900">Kampus SMK Prima Unggul</p>
                      <p className="mt-1 text-sm text-slate-600">
                        Pusat Pendidikan Vokasi & Teknologi Industri
                      </p>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-6">
                    <p className="text-xs font-medium text-red-200">
                      Kampus Terpadu · Tangerang Selatan
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      Lingkungan belajar berbasis laboratorium praktik industri dan tata kelola digital.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 4-column proof strip below hero split */}
            <div className="mt-12 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="p-6">
                <p className="font-mono text-2xl font-bold text-red-700 tabular-nums">3 Bidang</p>
                <p className="mt-1 text-sm font-medium text-slate-700">Rumpun Keahlian Utama</p>
              </div>
              <div className="p-6">
                <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums">6 Jurusan</p>
                <p className="mt-1 text-sm font-medium text-slate-700">TKJ, DKV, AK, BC, MPLB, BD</p>
              </div>
              <div className="p-6">
                <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums">3 Peran</p>
                <p className="mt-1 text-sm font-medium text-slate-700">Admin, Guru & Tendik</p>
              </div>
              <div className="p-6">
                <p className="font-mono text-2xl font-bold text-slate-950 tabular-nums">100%</p>
                <p className="mt-1 text-sm font-medium text-slate-700">Rekap Harian & Ekspor CSV</p>
              </div>
            </div>
          </div>
        </section>

        {/* Jurusan / Program Keahlian Section */}
        <section id="jurusan" className="border-b border-slate-200 bg-slate-50 py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-red-700">Kompetensi Keahlian</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 text-balance">
                  3 Bidang Keahlian dengan 6 Jurusan Siap Industri
                </h2>
                <p className="mt-3 text-base text-slate-600">
                  Setiap jurusan dibekali laboratorium praktik standar industri dan sistem pemantauan
                  kehadiran kelas yang dikelola langsung oleh guru pengampu.
                </p>
              </div>

              {/* Interactive segmented filter tabs */}
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
                {FILTER_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelectedField(option)}
                    className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selectedField === option
                        ? 'bg-red-700 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {option === 'Teknologi Informasi & Komunikasi'
                      ? 'Teknologi Informasi'
                      : option === 'Seni & Ekonomi Kreatif'
                        ? 'Seni & Kreatif'
                        : option}
                  </button>
                ))}
              </div>
            </div>

            {/* Majors Grid */}
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visibleMajors.map((major, idx) => (
                <article
                  key={major.code}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-red-300"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono font-semibold text-red-700">
                        0{idx + 1} · {major.code}
                      </span>
                      <span>{major.field}</span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-slate-950">{major.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{major.summary}</p>
                  </div>
                  <div className="mt-6 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
                    Kurikulum Vokasi Berbasis Proyek & Praktik Kerja Lapangan
                  </div>
                </article>
              ))}
            </div>

            {/* Facility Showcase (2-column split with real generated assets) */}
            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  {!labImgFailed ? (
                    <img
                      src="/src/assets/images/jurusan_tech_lab_1795138584381.jpg"
                      alt="Laboratorium komputer jaringan TKJ dan studio desain DKV SMK Prima Unggul"
                      referrerPolicy="no-referrer"
                      onError={() => setLabImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-500">
                      <BookOpen className="h-10 w-10 text-red-700" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-red-700">
                    Laboratorium TKJ & Studio DKV
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-slate-950">
                    Infrastruktur Jaringan Server & Workstation Desain Grafis
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Dilengkapi rak server fiber optik, perangkat routing industri, serta unit kerja
                    kalibrasi warna untuk praktik intensif siswa TKJ dan DKV.
                  </p>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  {!studioImgFailed ? (
                    <img
                      src="/src/assets/images/jurusan_broadcast_business_1795138584801.jpg"
                      alt="Studio penyiaran BC dan ruang praktik bisnis AK, MPLB, serta BD"
                      referrerPolicy="no-referrer"
                      onError={() => setStudioImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-500">
                      <Users className="h-10 w-10 text-red-700" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-red-700">
                    Studio Broadcasting & Inkubator Bisnis
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-slate-950">
                    Studio Produksi Siaran BC & Lab Keuangan Bisnis AK, MPLB, BD
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Menunjang simulasi produksi audio-visual profesional serta manajemen operasional
                    perkantoran modern, akuntansi digital, dan analitik pemasaran.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* System Workflow & Roles Section */}
        <section id="alur" className="border-b border-slate-200 bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-red-700">Tata Kelola Kehadiran Digital</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 text-balance">
                Satu Portal Terintegrasi untuk Seluruh Civitas Akademika
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Hak akses menu disesuaikan otomatis berdasarkan peran pengguna sehingga setiap unit
                kerja bekerja lebih cepat dan akurat.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              <div className="p-8">
                <div className="flex items-center gap-3 text-red-700">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  <span className="text-sm font-bold">01. Peran Admin</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-950">
                  Kontrol Penuh Data Master & Rekap Sekolah
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Kelola akun Admin, Guru, dan Tenaga Kependidikan secara menyeluruh.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Kelola basis data siswa (NIS, Nama, Kelas) untuk seluruh jurusan.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Akses rekap absensi karyawan maupun absensi siswa lengkap dengan ekspor CSV.</span>
                  </li>
                </ul>
              </div>

              <div className="p-8">
                <div className="flex items-center gap-3 text-red-700">
                  <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                  <span className="text-sm font-bold">02. Peran Guru</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-950">
                  Presensi Mandiri & Pencatatan Kehadiran Kelas
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Melakukan absensi masuk dan pulang secara mandiri setiap hari kerja.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Menginput kehadiran siswa per kelas (Hadir, Izin, Sakit, Alpa) secara massal.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Memantau rekap kehadiran siswa per rentang tanggal dan kelas.</span>
                  </li>
                </ul>
              </div>

              <div className="p-8">
                <div className="flex items-center gap-3 text-red-700">
                  <Users className="h-5 w-5" aria-hidden="true" />
                  <span className="text-sm font-bold">03. Tenaga Kependidikan</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-950">
                  Presensi Harian Staf & Riwayat Pribadi
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Dashboard ringkas status kehadiran harian secara langsung.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Catat jam masuk, jam pulang, atau pengajuan keterangan Izin dan Sakit.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>Pantau riwayat kehadiran pribadi yang tersimpan aman di sistem sekolah.</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-xl border border-red-200 bg-red-50/60 p-8 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-xl font-bold text-slate-950">
                  Siap Mengelola Absensi SMK Prima Unggul?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Masuk menggunakan akun staf terdaftar, atau daftarkan akun Admin pertama jika
                  instalasi baru dimulai.
                </p>
              </div>
              <Link
                to={user ? '/app' : '/login'}
                className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0"
              >
                <span>{user ? 'Ke Dashboard' : 'Masuk Sekarang'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer id="kontak" className="bg-slate-950 py-12 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-6 md:flex-row md:items-center">
          <div>
            <p className="text-base font-bold text-white">SMK Prima Unggul</p>
            <p className="mt-1 text-sm text-slate-400">
              Jl. Pendidikan Vokasi No. 88 · Program Keahlian TKJ, DKV, AK, BC, MPLB & BD
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <a href="#profil" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Profil Sekolah
            </a>
            <a href="#jurusan" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Program Keahlian
            </a>
            <Link
              to="/login"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Portal Login
            </Link>
            <span className="text-slate-500 whitespace-nowrap shrink-0">
              © 2026 SMK Prima Unggul
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
