import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  DashboardSummary,
  EmployeeAttendanceRecord,
  EmployeeAttendanceStatus,
  EmployeeAttendanceWithUser,
  PublicUser,
  Student,
  StudentAttendanceRecord,
  StudentAttendanceStatus,
  StudentAttendanceWithStudent,
  UserRole,
} from '../shared/types.ts';
import { getCurrentTimeString, getTodayDateString } from './store.ts';

interface ProfileRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  nip: string;
  position: string;
  created_at: string;
}

interface StudentRow {
  id: string;
  nis: string;
  name: string;
  kelas: string;
  created_at: string;
}

interface EmployeeAttRow {
  id: string;
  user_id: string;
  date: string;
  status: EmployeeAttendanceStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  note: string;
  updated_at: string;
  profiles?: ProfileRow | ProfileRow[] | null;
}

interface StudentAttRow {
  id: string;
  student_id: string;
  date: string;
  status: StudentAttendanceStatus;
  note: string;
  recorded_by_id: string | null;
  recorded_by_name: string;
  updated_at: string;
  students?: StudentRow | StudentRow[] | null;
}

let cachedAdminClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function getAdminClient(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.');
  }
  cachedAdminClient = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  return cachedAdminClient;
}

function createEphemeralAuthClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL!;
  const key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function mapProfile(row: ProfileRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    nip: row.nip || '-',
    position: row.position || '-',
    createdAt: row.created_at,
  };
}

function mapStudent(row: StudentRow): Student {
  return {
    id: row.id,
    nis: row.nis,
    name: row.name,
    kelas: row.kelas,
    createdAt: row.created_at,
  };
}

function mapEmployeeAttendance(row: EmployeeAttRow): EmployeeAttendanceRecord {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    status: row.status,
    checkInTime: row.check_in_time,
    checkOutTime: row.check_out_time,
    note: row.note || '',
    updatedAt: row.updated_at,
  };
}

function mapStudentAttendance(row: StudentAttRow): StudentAttendanceRecord {
  return {
    id: row.id,
    studentId: row.student_id,
    date: row.date,
    status: row.status,
    note: row.note || '',
    recordedById: row.recorded_by_id || '',
    recordedByName: row.recorded_by_name || '',
    updatedAt: row.updated_at,
  };
}

export async function sbHasAnyUsers(): Promise<boolean> {
  const supabase = getAdminClient();
  const { count, error } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true });
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

export async function sbGetUserById(id: string): Promise<PublicUser | null> {
  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapProfile(data as ProfileRow) : null;
}

export async function sbRegisterFirstAdmin(input: {
  name: string;
  email: string;
  password: string;
  nip?: string;
  position?: string;
}): Promise<PublicUser> {
  const exists = await sbHasAnyUsers();
  if (exists) {
    throw new Error('Registrasi publik ditutup. Hubungi Admin untuk membuat akun baru.');
  }

  const supabase = getAdminClient();
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanNip = (input.nip || '198501012010011001').trim();
  const cleanPosition = (input.position || 'Administrator Utama').trim();

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: cleanEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      name: cleanName,
      role: 'admin',
      nip: cleanNip,
      position: cleanPosition,
    },
  });

  if (authError || !authData.user) {
    throw new Error(authError?.message || 'Gagal mendaftarkan admin di Supabase Auth.');
  }

  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: authData.user.id,
        name: cleanName,
        email: cleanEmail,
        role: 'admin',
        nip: cleanNip,
        position: cleanPosition,
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single();

  if (profileError || !profileData) {
    throw new Error(profileError?.message || 'Gagal menyimpan profil admin di Supabase.');
  }

  return mapProfile(profileData as ProfileRow);
}

export async function sbAuthenticateUser(email: string, password: string): Promise<PublicUser | null> {
  const authClient = createEphemeralAuthClient();
  const { data, error } = await authClient.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.user) {
    return null;
  }
  return sbGetUserById(data.user.id);
}

export async function sbListUsers(): Promise<PublicUser[]> {
  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return ((data || []) as ProfileRow[]).map(mapProfile);
}

export async function sbCreateUserByAdmin(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  nip?: string;
  position?: string;
}): Promise<PublicUser> {
  const supabase = getAdminClient();
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanNip = (input.nip || '').trim() || '-';
  const defaultPosition =
    input.role === 'admin'
      ? 'Administrator Sistem'
      : input.role === 'guru'
        ? 'Guru Mata Pelajaran'
        : 'Staf Tata Usaha';
  const cleanPosition = (input.position || '').trim() || defaultPosition;

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: cleanEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      name: cleanName,
      role: input.role,
      nip: cleanNip,
      position: cleanPosition,
    },
  });

  if (authError || !authData.user) {
    throw new Error(authError?.message || 'Gagal membuat user di Supabase Auth.');
  }

  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: authData.user.id,
        name: cleanName,
        email: cleanEmail,
        role: input.role,
        nip: cleanNip,
        position: cleanPosition,
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single();

  if (profileError || !profileData) {
    throw new Error(profileError?.message || 'Gagal menyimpan profil pengguna.');
  }

  return mapProfile(profileData as ProfileRow);
}

export async function sbUpdateUserByAdmin(
  id: string,
  input: {
    name?: string;
    email?: string;
    role?: UserRole;
    nip?: string;
    position?: string;
    password?: string;
  },
): Promise<PublicUser> {
  const supabase = getAdminClient();
  const existing = await sbGetUserById(id);
  if (!existing) {
    throw new Error('User tidak ditemukan.');
  }

  if (input.role && existing.role === 'admin' && input.role !== 'admin') {
    const { count } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin');
    if ((count ?? 0) <= 1) {
      throw new Error('Minimal harus ada satu akun Admin aktif.');
    }
  }

  const nextName = input.name !== undefined ? input.name.trim() : existing.name;
  const nextEmail = input.email ? input.email.trim().toLowerCase() : existing.email;
  const nextRole = input.role ?? existing.role;
  const nextNip = input.nip !== undefined ? input.nip.trim() || '-' : existing.nip;
  const nextPosition = input.position !== undefined ? input.position.trim() || '-' : existing.position;

  const authUpdates: {
    email?: string;
    password?: string;
    user_metadata: Record<string, string>;
  } = {
    user_metadata: {
      name: nextName,
      role: nextRole,
      nip: nextNip,
      position: nextPosition,
    },
  };
  if (nextEmail !== existing.email) authUpdates.email = nextEmail;
  if (input.password && input.password.trim().length > 0) {
    authUpdates.password = input.password;
  }

  const { error: authError } = await supabase.auth.admin.updateUserById(id, authUpdates);
  if (authError) {
    throw new Error(authError.message);
  }

  const { data: updated, error: profileError } = await supabase
    .from('profiles')
    .update({
      name: nextName,
      email: nextEmail,
      role: nextRole,
      nip: nextNip,
      position: nextPosition,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (profileError || !updated) {
    throw new Error(profileError?.message || 'Gagal memperbarui profil user.');
  }

  return mapProfile(updated as ProfileRow);
}

export async function sbHardDeleteUserByAdmin(id: string, actingAdminId: string): Promise<void> {
  if (id === actingAdminId) {
    throw new Error('Tidak dapat menghapus akun yang sedang digunakan.');
  }
  const supabase = getAdminClient();
  const target = await sbGetUserById(id);
  if (!target) {
    throw new Error('User tidak ditemukan.');
  }
  if (target.role === 'admin') {
    const { count } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin');
    if ((count ?? 0) <= 1) {
      throw new Error('Minimal harus ada satu akun Admin aktif.');
    }
  }

  // Hard delete from Supabase Auth (cascades to profiles & employee_attendance via FK ON DELETE CASCADE)
  const { error } = await supabase.auth.admin.deleteUser(id);
  if (error) {
    throw new Error(error.message);
  }
}

export async function sbListStudents(filters?: { kelas?: string; search?: string }): Promise<Student[]> {
  const supabase = getAdminClient();
  let query = supabase.from('students').select('*').order('kelas').order('name');
  if (filters?.kelas && filters.kelas !== 'ALL') {
    query = query.eq('kelas', filters.kelas);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let students = ((data || []) as StudentRow[]).map(mapStudent);
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    students = students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q),
    );
  }
  return students;
}

export async function sbCreateStudent(input: { nis: string; name: string; kelas: string }): Promise<Student> {
  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from('students')
    .insert({
      nis: input.nis.trim(),
      name: input.name.trim(),
      kelas: input.kelas.trim(),
    })
    .select('*')
    .single();
  if (error || !data) {
    throw new Error(error?.message || 'Gagal menambahkan data siswa.');
  }
  return mapStudent(data as StudentRow);
}

export async function sbUpdateStudent(
  id: string,
  input: { nis?: string; name?: string; kelas?: string },
): Promise<Student> {
  const supabase = getAdminClient();
  const patch: Record<string, string> = {};
  if (input.nis !== undefined) patch.nis = input.nis.trim();
  if (input.name !== undefined) patch.name = input.name.trim();
  if (input.kelas !== undefined) patch.kelas = input.kelas.trim();

  const { data, error } = await supabase
    .from('students')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) {
    throw new Error(error?.message || 'Gagal memperbarui data siswa.');
  }
  return mapStudent(data as StudentRow);
}

export async function sbDeleteStudent(id: string): Promise<void> {
  const supabase = getAdminClient();
  const { error } = await supabase.from('students').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function sbGetMyEmployeeAttendance(userId: string): Promise<{
  today: string;
  todayRecord: EmployeeAttendanceRecord | null;
  history: EmployeeAttendanceRecord[];
}> {
  const supabase = getAdminClient();
  const today = getTodayDateString();
  const { data, error } = await supabase
    .from('employee_attendance')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);

  const history = ((data || []) as EmployeeAttRow[]).map(mapEmployeeAttendance);
  const todayRecord = history.find((r) => r.date === today) || null;
  return { today, todayRecord, history };
}

export async function sbSubmitMyEmployeeAttendance(
  userId: string,
  input: {
    action: 'checkin' | 'checkout' | 'status';
    status?: EmployeeAttendanceStatus;
    note?: string;
    date?: string;
  },
): Promise<EmployeeAttendanceRecord> {
  const supabase = getAdminClient();
  const date = input.date || getTodayDateString();
  const nowTime = getCurrentTimeString();
  const nowIso = new Date().toISOString();

  const { data: existing, error: fetchError } = await supabase
    .from('employee_attendance')
    .select('*')
    .eq('user_id', userId)
    .eq('date', date)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);

  if (input.action === 'checkout') {
    if (!existing) {
      throw new Error('Anda belum melakukan absen masuk hari ini.');
    }
    const row = existing as EmployeeAttRow;
    if (row.status !== 'Hadir') {
      throw new Error('Absen pulang hanya tersedia untuk status Hadir.');
    }
    const { data: updated, error } = await supabase
      .from('employee_attendance')
      .update({
        check_out_time: nowTime,
        note: input.note !== undefined ? input.note.trim() : row.note,
        updated_at: nowIso,
      })
      .eq('id', row.id)
      .select('*')
      .single();
    if (error || !updated) throw new Error(error?.message || 'Gagal mencatat absen pulang.');
    return mapEmployeeAttendance(updated as EmployeeAttRow);
  }

  const targetStatus: EmployeeAttendanceStatus =
    input.action === 'checkin' ? 'Hadir' : input.status || 'Hadir';

  const existingRow = existing as EmployeeAttRow | null;
  const payload = {
    user_id: userId,
    date,
    status: targetStatus,
    check_in_time:
      targetStatus === 'Hadir' ? existingRow?.check_in_time || nowTime : null,
    check_out_time: targetStatus === 'Hadir' ? existingRow?.check_out_time || null : null,
    note: input.note !== undefined ? input.note.trim() : existingRow?.note || '',
    updated_at: nowIso,
  };

  const { data: upserted, error } = await supabase
    .from('employee_attendance')
    .upsert(payload, { onConflict: 'user_id,date' })
    .select('*')
    .single();
  if (error || !upserted) throw new Error(error?.message || 'Gagal menyimpan absensi.');
  return mapEmployeeAttendance(upserted as EmployeeAttRow);
}

export async function sbGetEmployeeAttendanceRecap(filters?: {
  startDate?: string;
  endDate?: string;
  role?: string;
  status?: string;
  search?: string;
}): Promise<EmployeeAttendanceWithUser[]> {
  const supabase = getAdminClient();
  let query = supabase
    .from('employee_attendance')
    .select('*, profiles!inner(*)')
    .order('date', { ascending: false })
    .order('updated_at', { ascending: false });

  if (filters?.startDate) query = query.gte('date', filters.startDate);
  if (filters?.endDate) query = query.lte('date', filters.endDate);
  if (filters?.status && filters.status !== 'ALL') query = query.eq('status', filters.status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let results: EmployeeAttendanceWithUser[] = ((data || []) as EmployeeAttRow[])
    .map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      if (!profile) return null;
      return {
        ...mapEmployeeAttendance(row),
        userName: profile.name,
        userEmail: profile.email,
        userRole: profile.role,
        userNip: profile.nip,
        userPosition: profile.position,
      };
    })
    .filter((item): item is EmployeeAttendanceWithUser => item !== null);

  if (filters?.role && filters.role !== 'ALL') {
    results = results.filter((r) => r.userRole === filters.role);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    results = results.filter(
      (r) =>
        r.userName.toLowerCase().includes(q) ||
        r.userEmail.toLowerCase().includes(q) ||
        r.userNip.toLowerCase().includes(q) ||
        r.userPosition.toLowerCase().includes(q),
    );
  }

  return results;
}

export async function sbGetStudentAttendanceSheet(
  date: string,
  kelas?: string,
): Promise<Array<{ student: Student; attendance: StudentAttendanceRecord | null }>> {
  const supabase = getAdminClient();
  const [students, attRes] = await Promise.all([
    sbListStudents({ kelas }),
    supabase.from('student_attendance').select('*').eq('date', date),
  ]);
  if (attRes.error) throw new Error(attRes.error.message);

  const recMap = new Map(
    ((attRes.data || []) as StudentAttRow[]).map((r) => [r.student_id, mapStudentAttendance(r)]),
  );

  return students.map((student) => ({
    student,
    attendance: recMap.get(student.id) || null,
  }));
}

export async function sbSaveStudentAttendanceBatch(
  date: string,
  entries: Array<{ studentId: string; status: StudentAttendanceStatus; note?: string }>,
  actor: PublicUser,
): Promise<StudentAttendanceRecord[]> {
  if (entries.length === 0) return [];
  const supabase = getAdminClient();
  const nowIso = new Date().toISOString();

  const payload = entries.map((e) => ({
    student_id: e.studentId,
    date,
    status: e.status,
    note: (e.note || '').trim(),
    recorded_by_id: actor.id,
    recorded_by_name: actor.name,
    updated_at: nowIso,
  }));

  const { data, error } = await supabase
    .from('student_attendance')
    .upsert(payload, { onConflict: 'student_id,date' })
    .select('*');
  if (error) throw new Error(error.message);

  return ((data || []) as StudentAttRow[]).map(mapStudentAttendance);
}

export async function sbGetStudentAttendanceRecap(filters?: {
  startDate?: string;
  endDate?: string;
  kelas?: string;
  status?: string;
  search?: string;
}): Promise<StudentAttendanceWithStudent[]> {
  const supabase = getAdminClient();
  let query = supabase
    .from('student_attendance')
    .select('*, students!inner(*)')
    .order('date', { ascending: false });

  if (filters?.startDate) query = query.gte('date', filters.startDate);
  if (filters?.endDate) query = query.lte('date', filters.endDate);
  if (filters?.status && filters.status !== 'ALL') query = query.eq('status', filters.status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let results: StudentAttendanceWithStudent[] = ((data || []) as StudentAttRow[])
    .map((row) => {
      const student = Array.isArray(row.students) ? row.students[0] : row.students;
      if (!student) return null;
      return {
        ...mapStudentAttendance(row),
        studentNis: student.nis,
        studentName: student.name,
        studentKelas: student.kelas,
      };
    })
    .filter((item): item is StudentAttendanceWithStudent => item !== null);

  if (filters?.kelas && filters.kelas !== 'ALL') {
    results = results.filter((r) => r.studentKelas === filters.kelas);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    results = results.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.studentNis.toLowerCase().includes(q) ||
        r.studentKelas.toLowerCase().includes(q),
    );
  }

  return results;
}

export async function sbGetDashboardSummary(user: PublicUser): Promise<DashboardSummary> {
  const supabase = getAdminClient();
  const today = getTodayDateString();

  const [usersRes, studentsRes, empAttRes, studAttRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('students').select('*'),
    supabase.from('employee_attendance').select('*').eq('date', today),
    supabase.from('student_attendance').select('*').eq('date', today),
  ]);

  if (usersRes.error) throw new Error(usersRes.error.message);
  if (studentsRes.error) throw new Error(studentsRes.error.message);
  if (empAttRes.error) throw new Error(empAttRes.error.message);
  if (studAttRes.error) throw new Error(studAttRes.error.message);

  const totalUsers = usersRes.count ?? 0;
  const students = ((studentsRes.data || []) as StudentRow[]).map(mapStudent);
  const todayEmp = ((empAttRes.data || []) as EmployeeAttRow[]).map(mapEmployeeAttendance);
  const todayStud = ((studAttRes.data || []) as StudentAttRow[]).map(mapStudentAttendance);

  const myTodayAttendance = todayEmp.find((r) => r.userId === user.id) || null;
  const empHadir = todayEmp.filter((r) => r.status === 'Hadir').length;
  const empIzin = todayEmp.filter((r) => r.status === 'Izin').length;
  const empSakit = todayEmp.filter((r) => r.status === 'Sakit').length;
  const empBelumAbsen = Math.max(0, totalUsers - todayEmp.length);

  const studHadir = todayStud.filter((r) => r.status === 'Hadir').length;
  const studIzin = todayStud.filter((r) => r.status === 'Izin').length;
  const studSakit = todayStud.filter((r) => r.status === 'Sakit').length;
  const studAlpa = todayStud.filter((r) => r.status === 'Alpa').length;
  const studBelum = Math.max(0, students.length - todayStud.length);

  const recentEmployeeLogs =
    user.role === 'admin'
      ? (await sbGetEmployeeAttendanceRecap({ startDate: today, endDate: today })).slice(0, 8)
      : [];

  const classesMap = new Map<
    string,
    { kelas: string; total: number; hadir: number; izin: number; sakit: number; alpa: number }
  >();
  const studRecMap = new Map(todayStud.map((r) => [r.studentId, r.status]));

  for (const s of students) {
    if (!classesMap.has(s.kelas)) {
      classesMap.set(s.kelas, {
        kelas: s.kelas,
        total: 0,
        hadir: 0,
        izin: 0,
        sakit: 0,
        alpa: 0,
      });
    }
    const bucket = classesMap.get(s.kelas)!;
    bucket.total += 1;
    const status = studRecMap.get(s.id);
    if (status === 'Hadir') bucket.hadir += 1;
    else if (status === 'Izin') bucket.izin += 1;
    else if (status === 'Sakit') bucket.sakit += 1;
    else if (status === 'Alpa') bucket.alpa += 1;
  }

  return {
    today,
    totalUsers,
    totalStudents: students.length,
    myTodayAttendance,
    employeeTodayStats: {
      hadir: empHadir,
      izin: empIzin,
      sakit: empSakit,
      belumAbsen: empBelumAbsen,
    },
    studentTodayStats: {
      hadir: studHadir,
      izin: studIzin,
      sakit: studSakit,
      alpa: studAlpa,
      belumDiabsen: studBelum,
    },
    recentEmployeeLogs,
    classBreakdown:
      user.role === 'tenaga_kependidikan'
        ? []
        : Array.from(classesMap.values()).sort((a, b) => a.kelas.localeCompare(b.kelas)),
  };
}
