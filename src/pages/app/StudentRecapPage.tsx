import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { api, downloadCsv } from '../../lib/api';
import type { StudentAttendanceWithStudent } from '../../shared/types';

export default function StudentRecapPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [kelas, setKelas] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');

  const [allClasses, setAllClasses] = useState<string[]>([]);
  const [records, setRecords] = useState<StudentAttendanceWithStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRecap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recapRes, studentsRes] = await Promise.all([
        api.getStudentRecap({
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          kelas,
          status,
          search: search || undefined,
        }),
        api.getStudents(),
      ]);
      setRecords(recapRes.records);
      const classSet = Array.from(new Set(studentsRes.students.map((s) => s.kelas))).sort();
      setAllClasses(classSet);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat rekap absensi siswa.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, kelas, status, search]);

  useEffect(() => {
    void loadRecap();
  }, [loadRecap]);

  const totals = useMemo(() => {
    const t = { Hadir: 0, Izin: 0, Sakit: 0, Alpa: 0 };
    for (const r of records) {
      t[r.status] += 1;
    }
    return t;
  }, [records]);

  const handleExport = () => {
    downloadCsv(
      `rekap-absensi-siswa-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Tanggal', 'NIS', 'Nama Siswa', 'Kelas', 'Status', 'Catatan', 'Dicatat Oleh'],
      records.map((r) => [
        r.date,
        r.studentNis,
        r.studentName,
        r.studentKelas,
        r.status,
        r.note || '-',
        r.recordedByName,
      ]),
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-extrabold text-slate-950">Rekap Absensi Siswa</h2>
            <p className="text-xs text-slate-500">
              Laporan kehadiran siswa berdasarkan rentang tanggal, kelas, dan status
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            disabled={records.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Unduh CSV</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="recap-s-start" className="block text-xs font-semibold text-slate-600">
              Dari Tanggal
            </label>
            <input
              id="recap-s-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-red-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="recap-s-end" className="block text-xs font-semibold text-slate-600">
              Sampai Tanggal
            </label>
            <input
              id="recap-s-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-red-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="recap-s-kelas" className="block text-xs font-semibold text-slate-600">
              Kelas
            </label>
            <select
              id="recap-s-kelas"
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-700 focus:outline-none"
            >
              <option value="ALL">Semua Kelas</option>
              {allClasses.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="recap-s-status" className="block text-xs font-semibold text-slate-600">
              Status
            </label>
            <select
              id="recap-s-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-700 focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="Hadir">Hadir</option>
              <option value="Izin">Izin</option>
              <option value="Sakit">Sakit</option>
              <option value="Alpa">Alpa</option>
            </select>
          </div>

          <div>
            <label htmlFor="recap-s-search" className="block text-xs font-semibold text-slate-600">
              Cari Siswa / NIS
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="recap-s-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nama atau NIS..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Totals Summary */}
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs font-medium text-slate-600">
          <span>
            Total Catatan:{' '}
            <strong className="font-mono tabular-nums text-slate-950">{records.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Hadir:{' '}
            <strong className="font-mono tabular-nums text-emerald-700">{totals.Hadir}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Izin: <strong className="font-mono tabular-nums text-amber-700">{totals.Izin}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Sakit: <strong className="font-mono tabular-nums text-sky-700">{totals.Sakit}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Alpa: <strong className="font-mono tabular-nums text-red-700">{totals.Alpa}</strong>
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="space-y-2 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada catatan absensi siswa yang cocok dengan filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-6 py-3">Tanggal</th>
                  <th className="px-4 py-3">NIS</th>
                  <th className="px-4 py-3">Nama Siswa</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-6 py-3">Dicatat Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/80">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-700">
                      {rec.date}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                      {rec.studentNis}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{rec.studentName}</td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {rec.studentKelas}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-semibold ${
                          rec.status === 'Hadir'
                            ? 'text-emerald-700'
                            : rec.status === 'Izin'
                              ? 'text-amber-700'
                              : rec.status === 'Sakit'
                                ? 'text-sky-700'
                                : 'text-red-700'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{rec.note || '-'}</td>
                    <td className="px-6 py-3 text-slate-600">{rec.recordedByName}</td>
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
