import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCheck, Save, Search } from 'lucide-react';
import { api } from '../../lib/api';
import type { Student, StudentAttendanceStatus } from '../../shared/types';

interface SheetRowState {
  student: Student;
  status: StudentAttendanceStatus;
  note: string;
  alreadySaved: boolean;
}

const STATUS_OPTIONS: StudentAttendanceStatus[] = ['Hadir', 'Izin', 'Sakit', 'Alpa'];

export default function StudentAttendancePage() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedKelas, setSelectedKelas] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [allClasses, setAllClasses] = useState<string[]>([]);
  const [rows, setRows] = useState<SheetRowState[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadSheet = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const [sheetRes, allStudentsRes] = await Promise.all([
        api.getStudentAttendanceSheet(date, selectedKelas === 'ALL' ? undefined : selectedKelas),
        api.getStudents(),
      ]);

      const classSet = Array.from(new Set(allStudentsRes.students.map((s) => s.kelas))).sort();
      setAllClasses(classSet);

      setRows(
        sheetRes.items.map((item) => ({
          student: item.student,
          status: item.attendance?.status || 'Hadir',
          note: item.attendance?.note || '',
          alreadySaved: Boolean(item.attendance),
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat lembar absensi siswa.');
    } finally {
      setLoading(false);
    }
  }, [date, selectedKelas]);

  useEffect(() => {
    void loadSheet();
  }, [loadSheet]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.trim().toLowerCase();
    return rows.filter(
      (r) =>
        r.student.name.toLowerCase().includes(q) ||
        r.student.nis.toLowerCase().includes(q) ||
        r.student.kelas.toLowerCase().includes(q),
    );
  }, [rows, search]);

  const counts = useMemo(() => {
    const summary = { Hadir: 0, Izin: 0, Sakit: 0, Alpa: 0 };
    for (const r of filteredRows) {
      summary[r.status] += 1;
    }
    return summary;
  }, [filteredRows]);

  const setRowStatus = (studentId: string, status: StudentAttendanceStatus) => {
    setRows((prev) =>
      prev.map((row) => (row.student.id === studentId ? { ...row, status } : row)),
    );
  };

  const setRowNote = (studentId: string, note: string) => {
    setRows((prev) =>
      prev.map((row) => (row.student.id === studentId ? { ...row, note } : row)),
    );
  };

  const markAllPresent = () => {
    const visibleIds = new Set(filteredRows.map((r) => r.student.id));
    setRows((prev) =>
      prev.map((row) => (visibleIds.has(row.student.id) ? { ...row, status: 'Hadir' } : row)),
    );
  };

  const handleSave = async () => {
    if (rows.length === 0) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = rows.map((r) => ({
        studentId: r.student.id,
        status: r.status,
        note: r.note,
      }));
      const res = await api.saveStudentAttendanceBatch(date, payload);
      setSuccess(`Berhasil menyimpan absensi ${res.savedCount} siswa untuk tanggal ${date}.`);
      setRows((prev) => prev.map((r) => ({ ...r, alreadySaved: true })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan absensi siswa.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Filter & Save Toolbar */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-end">
            <div>
              <label htmlFor="att-date" className="block text-xs font-semibold text-slate-600">
                Tanggal Absensi
              </label>
              <input
                id="att-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-red-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="att-kelas" className="block text-xs font-semibold text-slate-600">
                Filter Kelas
              </label>
              <select
                id="att-kelas"
                value={selectedKelas}
                onChange={(e) => setSelectedKelas(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-700 focus:outline-none sm:w-44"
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
              <label htmlFor="att-search" className="block text-xs font-semibold text-slate-600">
                Cari NIS / Nama
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="att-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari siswa..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none sm:w-56"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={markAllPresent}
              disabled={filteredRows.length === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-900 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Tandai Semua Hadir</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving || rows.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Absensi'}</span>
            </button>
          </div>
        </div>

        {/* Live Counters */}
        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs font-medium text-slate-600">
          <span>
            Ditampilkan:{' '}
            <strong className="font-mono tabular-nums text-slate-950">{filteredRows.length}</strong>{' '}
            siswa
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Hadir:{' '}
            <strong className="font-mono tabular-nums text-emerald-700">{counts.Hadir}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Izin: <strong className="font-mono tabular-nums text-amber-700">{counts.Izin}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Sakit: <strong className="font-mono tabular-nums text-sky-700">{counts.Sakit}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Alpa: <strong className="font-mono tabular-nums text-red-700">{counts.Alpa}</strong>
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

        {success && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {success}
          </div>
        )}
      </section>

      {/* Attendance Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="space-y-2 p-6">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-11 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada siswa yang sesuai dengan filter kelas atau pencarian saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-6 py-3">NIS</th>
                  <th className="px-4 py-3">Nama Siswa</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Status Kehadiran</th>
                  <th className="px-6 py-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((row) => (
                  <tr key={row.student.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-600">
                      {row.student.nis}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {row.student.name}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {row.student.kelas}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                        {STATUS_OPTIONS.map((option) => {
                          const active = row.status === option;
                          const activeClass =
                            option === 'Hadir'
                              ? 'bg-emerald-700 text-white'
                              : option === 'Izin'
                                ? 'bg-amber-600 text-white'
                                : option === 'Sakit'
                                  ? 'bg-sky-700 text-white'
                                  : 'bg-red-700 text-white';
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setRowStatus(row.student.id, option)}
                              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                                active ? activeClass : 'text-slate-600 hover:text-slate-950'
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <input
                        type="text"
                        value={row.note}
                        onChange={(e) => setRowNote(row.student.id, e.target.value)}
                        placeholder="Catatan opsional"
                        className="w-full min-w-[160px] rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none"
                      />
                    </td>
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
