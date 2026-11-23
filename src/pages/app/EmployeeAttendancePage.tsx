import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, LogIn, LogOut as LogOutIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import {
  ROLE_LABELS,
  type EmployeeAttendanceRecord,
  type EmployeeAttendanceStatus,
} from '../../shared/types';

export default function EmployeeAttendancePage() {
  const { user } = useAuth();
  const [today, setToday] = useState('');
  const [todayRecord, setTodayRecord] = useState<EmployeeAttendanceRecord | null>(null);
  const [history, setHistory] = useState<EmployeeAttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [leaveStatus, setLeaveStatus] = useState<EmployeeAttendanceStatus>('Izin');
  const [note, setNote] = useState('');

  const loadMyAttendance = async () => {
    try {
      setError(null);
      const data = await api.getMyEmployeeAttendance();
      setToday(data.today);
      setTodayRecord(data.todayRecord);
      setHistory(data.history);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data absensi karyawan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMyAttendance();
  }, []);

  const handleCheckIn = async () => {
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await api.submitMyEmployeeAttendance({ action: 'checkin', note });
      setSuccess('Absensi masuk berhasil dicatat.');
      setNote('');
      await loadMyAttendance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat absen masuk.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await api.submitMyEmployeeAttendance({ action: 'checkout', note });
      setSuccess('Absensi pulang berhasil dicatat.');
      setNote('');
      await loadMyAttendance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat absen pulang.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeaveSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setError('Mohon isi keterangan alasan izin atau sakit.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await api.submitMyEmployeeAttendance({
        action: 'status',
        status: leaveStatus,
        note,
      });
      setSuccess(`Status ${leaveStatus} hari ini berhasil disimpan.`);
      setNote('');
      await loadMyAttendance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan keterangan ketidakhadiran.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold text-red-700">
              Presensi Mandiri Karyawan · {ROLE_LABELS[user.role]}
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-slate-950">{user.name}</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              NIP: <span className="font-mono tabular-nums">{user.nip}</span> · {user.position}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-slate-500">Tanggal Hari Ini</p>
            <p className="mt-0.5 font-mono text-lg font-bold text-slate-950 tabular-nums">
              {today || new Date().toISOString().slice(0, 10)}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}

        {success && (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {success}
          </div>
        )}

        {loading ? (
          <div className="mt-6 h-36 animate-pulse rounded-lg bg-slate-100" />
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Check-in / Check-out Column */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                {todayRecord ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Clock className="h-4 w-4 text-red-700" aria-hidden="true" />
                )}
                <span>Kehadiran Hari Ini</span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 border-y border-slate-200 py-3.5 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <p className="mt-0.5 font-bold text-slate-950">
                    {todayRecord?.status || 'Belum Absen'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Jam Masuk</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {todayRecord?.checkInTime || '--:--:--'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Jam Pulang</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {todayRecord?.checkOutTime || '--:--:--'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={submitting || (todayRecord !== null && todayRecord.status === 'Hadir')}
                  onClick={handleCheckIn}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {todayRecord?.status === 'Hadir' ? 'Sudah Absen Masuk' : 'Absen Masuk (Hadir)'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    submitting ||
                    !todayRecord ||
                    todayRecord.status !== 'Hadir' ||
                    Boolean(todayRecord.checkOutTime)
                  }
                  onClick={handleCheckOut}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-900 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <LogOutIcon className="h-4 w-4" aria-hidden="true" />
                  <span>{todayRecord?.checkOutTime ? 'Sudah Absen Pulang' : 'Absen Pulang'}</span>
                </button>
              </div>
            </div>

            {/* Leave / Sick Form */}
            <form
              onSubmit={handleLeaveSubmit}
              className="rounded-lg border border-slate-200 bg-white p-5"
            >
              <h3 className="text-sm font-bold text-slate-900">Pengajuan Keterangan Tidak Hadir</h3>
              <p className="mt-1 text-xs text-slate-500">
                Gunakan formulir ini jika berhalangan hadir karena Izin dinas/pribadi atau Sakit.
              </p>

              <div className="mt-4 flex items-center gap-2">
                {(['Izin', 'Sakit'] as const).map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    onClick={() => setLeaveStatus(statusOption)}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                      leaveStatus === statusOption
                        ? 'bg-red-700 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {statusOption}
                  </button>
                ))}
              </div>

              <div className="mt-3">
                <label htmlFor="leave-note" className="block text-xs font-semibold text-slate-700">
                  Keterangan / Alasan
                </label>
                <input
                  id="leave-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Tugas dinas luar / Surat keterangan dokter"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-4 rounded-lg border border-red-700 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
              >
                Simpan Status {leaveStatus}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Personal Attendance History */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-bold text-slate-950">Riwayat Absensi Pribadi</h3>
          <p className="text-xs text-slate-500">Catatan kehadiran Anda yang tersimpan di server</p>
        </div>

        {history.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada riwayat absensi tercatat. Silakan lakukan absen masuk di atas.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-6 py-3">Tanggal</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Jam Masuk</th>
                  <th className="px-4 py-3 text-right">Jam Pulang</th>
                  <th className="px-6 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80">
                    <td className="px-6 py-3 font-mono tabular-nums font-medium text-slate-900">
                      {rec.date}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-semibold ${
                          rec.status === 'Hadir'
                            ? 'text-emerald-700'
                            : rec.status === 'Izin'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {rec.checkInTime || '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {rec.checkOutTime || '-'}
                    </td>
                    <td className="px-6 py-3 text-slate-600">{rec.note || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
