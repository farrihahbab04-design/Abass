import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ROLE_LABELS, type DashboardSummary } from '../../shared/types';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [nowTime, setNowTime] = useState(() =>
    new Date().toLocaleTimeString('id-ID', { hour12: false }),
  );

  const loadSummary = async () => {
    try {
      setError(null);
      const data = await api.getDashboard();
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat ringkasan dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSummary();
    const timer = setInterval(() => {
      setNowTime(new Date().toLocaleTimeString('id-ID', { hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleQuickAttendance = async (action: 'checkin' | 'checkout') => {
    setQuickLoading(true);
    try {
      await api.submitMyEmployeeAttendance({ action });
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat presensi.');
    } finally {
      setQuickLoading(false);
    }
  };

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const isGuru = user.role === 'guru';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Welcome & Live Clock Banner */}
      <section className="flex flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-red-700">
            {ROLE_LABELS[user.role]} · SMK Prima Unggul
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
            Selamat Datang, {user.name}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pantau status kehadiran harian Anda dan kelola operasional presensi sekolah dari satu
            tempat.
          </p>
        </div>

        <div className="flex items-center gap-4 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-slate-500">
              {new Date().toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <p className="mt-0.5 font-mono text-2xl font-bold text-slate-950 tabular-nums">
              {nowTime}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : (
        summary && (
          <>
            {/* Personal Self-Attendance Strip */}
            <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
                  {summary.myTodayAttendance ? (
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Presensi Pribadi Hari Ini ({summary.today})
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-950">
                    {summary.myTodayAttendance
                      ? `Status: ${summary.myTodayAttendance.status}`
                      : 'Anda belum melakukan absensi hari ini'}
                  </p>
                  {summary.myTodayAttendance && (
                    <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums">
                      Masuk: {summary.myTodayAttendance.checkInTime || '-'} · Pulang:{' '}
                      {summary.myTodayAttendance.checkOutTime || '-'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!summary.myTodayAttendance && (
                  <button
                    type="button"
                    disabled={quickLoading}
                    onClick={() => handleQuickAttendance('checkin')}
                    className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {quickLoading ? 'Menyimpan...' : 'Absen Masuk Sekarang'}
                  </button>
                )}
                {summary.myTodayAttendance &&
                  summary.myTodayAttendance.status === 'Hadir' &&
                  !summary.myTodayAttendance.checkOutTime && (
                    <button
                      type="button"
                      disabled={quickLoading}
                      onClick={() => handleQuickAttendance('checkout')}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {quickLoading ? 'Menyimpan...' : 'Absen Pulang'}
                    </button>
                  )}
                <Link
                  to="/app/absensi-karyawan"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-red-700 hover:text-red-700 whitespace-nowrap shrink-0"
                >
                  <span>Kelola Absensi Saya</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Role-Specific KPI Grid */}
            <section className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
              {isAdmin && (
                <>
                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Karyawan Hadir Hari Ini</p>
                    <p className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
                      {summary.employeeTodayStats.hadir}
                      <span className="text-base font-medium text-slate-400">
                        {' '}
                        / {summary.totalUsers}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Izin: {summary.employeeTodayStats.izin} · Sakit:{' '}
                      {summary.employeeTodayStats.sakit}
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Siswa Hadir Hari Ini</p>
                    <p className="mt-2 font-mono text-3xl font-bold text-red-700 tabular-nums">
                      {summary.studentTodayStats.hadir}
                      <span className="text-base font-medium text-slate-400">
                        {' '}
                        / {summary.totalStudents}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Izin: {summary.studentTodayStats.izin} · Sakit:{' '}
                      {summary.studentTodayStats.sakit} · Alpa: {summary.studentTodayStats.alpa}
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Total Siswa Terdaftar</p>
                    <p className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
                      {summary.totalStudents}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {summary.classBreakdown.length} Rombongan Belajar
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Total Akun Karyawan</p>
                    <p className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
                      {summary.totalUsers}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Belum absen hari ini: {summary.employeeTodayStats.belumAbsen}
                    </p>
                  </div>
                </>
              )}

              {isGuru && (
                <>
                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Status Absensi Saya</p>
                    <p className="mt-2 text-2xl font-bold text-slate-950">
                      {summary.myTodayAttendance?.status || 'Belum Absen'}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                      Masuk: {summary.myTodayAttendance?.checkInTime || '-'}
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Siswa Hadir Hari Ini</p>
                    <p className="mt-2 font-mono text-3xl font-bold text-red-700 tabular-nums">
                      {summary.studentTodayStats.hadir}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Dari total {summary.totalStudents} siswa aktif
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Siswa Tidak Hadir</p>
                    <p className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
                      {summary.studentTodayStats.izin +
                        summary.studentTodayStats.sakit +
                        summary.studentTodayStats.alpa}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Izin: {summary.studentTodayStats.izin} · Sakit:{' '}
                      {summary.studentTodayStats.sakit} · Alpa: {summary.studentTodayStats.alpa}
                    </p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Belum Diabsen Hari Ini</p>
                    <p className="mt-2 font-mono text-3xl font-bold text-slate-950 tabular-nums">
                      {summary.studentTodayStats.belumDiabsen}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      <Link to="/app/absensi-siswa" className="font-semibold text-red-700 hover:underline">
                        Input absensi kelas →
                      </Link>
                    </p>
                  </div>
                </>
              )}

              {user.role === 'tenaga_kependidikan' && (
                <>
                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Status Hari Ini</p>
                    <p className="mt-2 text-2xl font-bold text-red-700">
                      {summary.myTodayAttendance?.status || 'Belum Absen'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Tanggal {summary.today}</p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Jam Masuk</p>
                    <p className="mt-2 font-mono text-2xl font-bold text-slate-950 tabular-nums">
                      {summary.myTodayAttendance?.checkInTime || '--:--:--'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Waktu kedatangan</p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Jam Pulang</p>
                    <p className="mt-2 font-mono text-2xl font-bold text-slate-950 tabular-nums">
                      {summary.myTodayAttendance?.checkOutTime || '--:--:--'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Waktu kepulangan</p>
                  </div>

                  <div className="p-6">
                    <p className="text-xs font-medium text-slate-500">Unit Kerja</p>
                    <p className="mt-2 text-base font-bold text-slate-950">{user.position}</p>
                    <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                      NIP: {user.nip}
                    </p>
                  </div>
                </>
              )}
            </section>

            {/* Student Class Breakdown for Admin & Guru */}
            {(isAdmin || isGuru) && summary.classBreakdown.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-950">
                      Ringkasan Kehadiran Siswa per Kelas ({summary.today})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Data kehadiran berdasarkan input guru hari ini
                    </p>
                  </div>
                  <Link
                    to="/app/absensi-siswa"
                    className="text-xs font-semibold text-red-700 hover:underline whitespace-nowrap"
                  >
                    Buka Absensi Siswa →
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-6 py-3">Kelas</th>
                        <th className="px-4 py-3 text-right">Total Siswa</th>
                        <th className="px-4 py-3 text-right">Hadir</th>
                        <th className="px-4 py-3 text-right">Izin</th>
                        <th className="px-4 py-3 text-right">Sakit</th>
                        <th className="px-6 py-3 text-right">Alpa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {summary.classBreakdown.map((row) => (
                        <tr key={row.kelas} className="hover:bg-slate-50/80">
                          <td className="px-6 py-3 font-semibold text-slate-900">{row.kelas}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                            {row.total}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                            {row.hadir}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-700">
                            {row.izin}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-sky-700">
                            {row.sakit}
                          </td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums text-red-700">
                            {row.alpa}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Recent Employee Check-ins for Admin */}
            {isAdmin && (
              <section className="rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-950">
                      Log Absensi Karyawan Hari Ini
                    </h3>
                    <p className="text-xs text-slate-500">
                      Pembaruan kehadiran seluruh peran pegawai
                    </p>
                  </div>
                  <Link
                    to="/app/rekap-karyawan"
                    className="text-xs font-semibold text-red-700 hover:underline whitespace-nowrap"
                  >
                    Lihat Rekap Lengkap →
                  </Link>
                </div>

                {summary.recentEmployeeLogs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    Belum ada karyawan yang melakukan presensi hari ini.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-6 py-3">Nama Karyawan</th>
                          <th className="px-4 py-3">Peran</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Jam Masuk</th>
                          <th className="px-6 py-3 text-right">Jam Pulang</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {summary.recentEmployeeLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50/80">
                            <td className="px-6 py-3">
                              <p className="font-semibold text-slate-900">{log.userName}</p>
                              <p className="text-xs text-slate-500">{log.userPosition}</p>
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              {ROLE_LABELS[log.userRole]}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-semibold ${
                                  log.status === 'Hadir'
                                    ? 'text-emerald-700'
                                    : log.status === 'Izin'
                                      ? 'text-amber-700'
                                      : 'text-red-700'
                                }`}
                              >
                                {log.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                              {log.checkInTime || '-'}
                            </td>
                            <td className="px-6 py-3 text-right font-mono tabular-nums text-slate-700">
                              {log.checkOutTime || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </>
        )
      )}
    </div>
  );
}
