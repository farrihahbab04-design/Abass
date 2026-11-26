import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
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

interface StoredUser extends PublicUser {
  passwordHash: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  students: Student[];
  employeeAttendance: EmployeeAttendanceRecord[];
  studentAttendance: StudentAttendanceRecord[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'smk-prima-unggul-data')
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'smk-absensi-db.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(process.cwd() + ':smk-prima-unggul-secret').digest('hex');

const INITIAL_STUDENTS: Array<{ nis: string; name: string; kelas: string }> = [
  { nis: '20260101', name: 'Aditya Pratama Wijaya', kelas: 'X TKJ 1' },
  { nis: '20260102', name: 'Siti Nurhaliza Putri', kelas: 'X TKJ 1' },
  { nis: '20260103', name: 'Muhammad Rizky Ramadhan', kelas: 'X TKJ 1' },
  { nis: '20260104', name: 'Nadia Kusuma Wardani', kelas: 'X TKJ 1' },
  { nis: '20260201', name: 'Bagas Maulana Hakim', kelas: 'XI DKV 1' },
  { nis: '20260202', name: 'Aulia Rahmawati', kelas: 'XI DKV 1' },
  { nis: '20260203', name: 'Fajar Dwi Santoso', kelas: 'XI DKV 1' },
  { nis: '20260204', name: 'Clarissa Putri Anjani', kelas: 'XI DKV 1' },
  { nis: '20260301', name: 'Dewi Lestari Ningrum', kelas: 'XII AK 1' },
  { nis: '20260302', name: 'Hendra Gunawan', kelas: 'XII AK 1' },
  { nis: '20260303', name: 'Rina Marlina Sari', kelas: 'XII AK 1' },
  { nis: '20260401', name: 'Kevin Alexander Tan', kelas: 'XI BC 1' },
  { nis: '20260402', name: 'Salsabila Az-Zahra', kelas: 'XI BC 1' },
  { nis: '20260403', name: 'Dimas Arya Saputra', kelas: 'XI BC 1' },
  { nis: '20260501', name: 'Putri Ayu Wulandari', kelas: 'X MPLB 1' },
  { nis: '20260502', name: 'Taufik Hidayatullah', kelas: 'X MPLB 1' },
  { nis: '20260503', name: 'Melati Sukma Dewi', kelas: 'X MPLB 1' },
  { nis: '20260601', name: 'Rafi Akbar Nugroho', kelas: 'XII BD 1' },
  { nis: '20260602', name: 'Zahra Amelia Kartika', kelas: 'XII BD 1' },
  { nis: '20260603', name: 'Ilham Kurniawan', kelas: 'XII BD 1' },
];

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  return [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

function createInitialDb(): DatabaseSchema {
  const nowIso = new Date().toISOString();
  return {
    users: [],
    students: INITIAL_STUDENTS.map((s) => ({
      id: crypto.randomUUID(),
      nis: s.nis,
      name: s.name,
      kelas: s.kelas,
      createdAt: nowIso,
    })),
    employeeAttendance: [],
    studentAttendance: [],
  };
}

let cachedDb: DatabaseSchema | null = null;

function ensureDbLoaded(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    cachedDb = createInitialDb();
    persistDb(cachedDb);
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    cachedDb = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      students: Array.isArray(parsed.students) ? parsed.students : [],
      employeeAttendance: Array.isArray(parsed.employeeAttendance) ? parsed.employeeAttendance : [],
      studentAttendance: Array.isArray(parsed.studentAttendance) ? parsed.studentAttendance : [],
    };
  } catch {
    cachedDb = createInitialDb();
    persistDb(cachedDb);
  }
  return cachedDb;
}

function persistDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
    };
    if (!decoded.sub || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    const db = ensureDbLoaded();
    const exists = db.users.some((u) => u.id === decoded.sub);
    return exists ? decoded.sub : null;
  } catch {
    return null;
  }
}

function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    nip: user.nip,
    position: user.position,
    createdAt: user.createdAt,
  };
}

export function hasAnyUsers(): boolean {
  return ensureDbLoaded().users.length > 0;
}

export function getUserById(id: string): PublicUser | null {
  const user = ensureDbLoaded().users.find((u) => u.id === id);
  return user ? toPublicUser(user) : null;
}

export function registerFirstAdmin(input: {
  name: string;
  email: string;
  password: string;
  nip?: string;
  position?: string;
}): PublicUser {
  const db = ensureDbLoaded();
  if (db.users.length > 0) {
    throw new Error('Registrasi publik ditutup. Hubungi Admin untuk membuat akun baru.');
  }
  const normalizedEmail = input.email.trim().toLowerCase();
  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: normalizedEmail,
    role: 'admin',
    nip: (input.nip || '198501012010011001').trim(),
    position: (input.position || 'Administrator Utama').trim(),
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  persistDb(db);
  return toPublicUser(newUser);
}

export function authenticateUser(email: string, password: string): PublicUser | null {
  const db = ensureDbLoaded();
  const normalizedEmail = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return toPublicUser(user);
}

export function listUsers(): PublicUser[] {
  return ensureDbLoaded()
    .users.map(toPublicUser)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function createUserByAdmin(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  nip?: string;
  position?: string;
}): PublicUser {
  const db = ensureDbLoaded();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('Email sudah terdaftar di sistem.');
  }
  const defaultPosition =
    input.role === 'admin'
      ? 'Administrator Sistem'
      : input.role === 'guru'
        ? 'Guru Mata Pelajaran'
        : 'Staf Tata Usaha';
  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: normalizedEmail,
    role: input.role,
    nip: (input.nip || '').trim() || '-',
    position: (input.position || '').trim() || defaultPosition,
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  persistDb(db);
  return toPublicUser(newUser);
}

export function updateUserByAdmin(
  id: string,
  input: {
    name?: string;
    email?: string;
    role?: UserRole;
    nip?: string;
    position?: string;
    password?: string;
  },
): PublicUser {
  const db = ensureDbLoaded();
  const idx = db.users.findIndex((u) => u.id === id);
  if (idx === -1) {
    throw new Error('User tidak ditemukan.');
  }
  const existing = db.users[idx];

  if (input.role && existing.role === 'admin' && input.role !== 'admin') {
    const adminCount = db.users.filter((u) => u.role === 'admin').length;
    if (adminCount <= 1) {
      throw new Error('Minimal harus ada satu akun Admin aktif.');
    }
  }

  const nextEmail = input.email ? input.email.trim().toLowerCase() : existing.email;
  if (nextEmail !== existing.email && db.users.some((u) => u.id !== id && u.email.toLowerCase() === nextEmail)) {
    throw new Error('Email sudah digunakan oleh akun lain.');
  }

  const updated: StoredUser = {
    ...existing,
    name: input.name !== undefined ? input.name.trim() : existing.name,
    email: nextEmail,
    role: input.role ?? existing.role,
    nip: input.nip !== undefined ? input.nip.trim() || '-' : existing.nip,
    position: input.position !== undefined ? input.position.trim() || '-' : existing.position,
    passwordHash:
      input.password && input.password.trim().length > 0
        ? hashPassword(input.password)
        : existing.passwordHash,
  };
  db.users[idx] = updated;
  persistDb(db);
  return toPublicUser(updated);
}

export function hardDeleteUserByAdmin(id: string, actingAdminId: string): void {
  const db = ensureDbLoaded();
  if (id === actingAdminId) {
    throw new Error('Tidak dapat menghapus akun yang sedang digunakan.');
  }
  const target = db.users.find((u) => u.id === id);
  if (!target) {
    throw new Error('User tidak ditemukan.');
  }
  if (target.role === 'admin') {
    const adminCount = db.users.filter((u) => u.role === 'admin').length;
    if (adminCount <= 1) {
      throw new Error('Minimal harus ada satu akun Admin aktif.');
    }
  }
  db.users = db.users.filter((u) => u.id !== id);
  db.employeeAttendance = db.employeeAttendance.filter((rec) => rec.userId !== id);
  persistDb(db);
}

export function listStudents(filters?: { kelas?: string; search?: string }): Student[] {
  const db = ensureDbLoaded();
  let result = [...db.students];
  if (filters?.kelas && filters.kelas !== 'ALL') {
    result = result.filter((s) => s.kelas === filters.kelas);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q),
    );
  }
  return result.sort((a, b) => a.kelas.localeCompare(b.kelas) || a.name.localeCompare(b.name));
}

export function createStudent(input: { nis: string; name: string; kelas: string }): Student {
  const db = ensureDbLoaded();
  const cleanNis = input.nis.trim();
  if (db.students.some((s) => s.nis.toLowerCase() === cleanNis.toLowerCase())) {
    throw new Error(`NIS ${cleanNis} sudah terdaftar.`);
  }
  const student: Student = {
    id: crypto.randomUUID(),
    nis: cleanNis,
    name: input.name.trim(),
    kelas: input.kelas.trim(),
    createdAt: new Date().toISOString(),
  };
  db.students.push(student);
  persistDb(db);
  return student;
}

export function updateStudent(
  id: string,
  input: { nis?: string; name?: string; kelas?: string },
): Student {
  const db = ensureDbLoaded();
  const idx = db.students.findIndex((s) => s.id === id);
  if (idx === -1) {
    throw new Error('Data siswa tidak ditemukan.');
  }
  const existing = db.students[idx];
  const nextNis = input.nis !== undefined ? input.nis.trim() : existing.nis;
  if (
    nextNis.toLowerCase() !== existing.nis.toLowerCase() &&
    db.students.some((s) => s.id !== id && s.nis.toLowerCase() === nextNis.toLowerCase())
  ) {
    throw new Error(`NIS ${nextNis} sudah digunakan oleh siswa lain.`);
  }
  const updated: Student = {
    ...existing,
    nis: nextNis,
    name: input.name !== undefined ? input.name.trim() : existing.name,
    kelas: input.kelas !== undefined ? input.kelas.trim() : existing.kelas,
  };
  db.students[idx] = updated;
  persistDb(db);
  return updated;
}

export function deleteStudent(id: string): void {
  const db = ensureDbLoaded();
  const exists = db.students.some((s) => s.id === id);
  if (!exists) {
    throw new Error('Data siswa tidak ditemukan.');
  }
  db.students = db.students.filter((s) => s.id !== id);
  db.studentAttendance = db.studentAttendance.filter((r) => r.studentId !== id);
  persistDb(db);
}

export function getMyEmployeeAttendance(userId: string): {
  today: string;
  todayRecord: EmployeeAttendanceRecord | null;
  history: EmployeeAttendanceRecord[];
} {
  const db = ensureDbLoaded();
  const today = getTodayDateString();
  const history = db.employeeAttendance
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
  const todayRecord = history.find((r) => r.date === today) || null;
  return { today, todayRecord, history };
}

export function submitMyEmployeeAttendance(
  userId: string,
  input: {
    action: 'checkin' | 'checkout' | 'status';
    status?: EmployeeAttendanceStatus;
    note?: string;
    date?: string;
  },
): EmployeeAttendanceRecord {
  const db = ensureDbLoaded();
  const date = input.date || getTodayDateString();
  const nowTime = getCurrentTimeString();
  const nowIso = new Date().toISOString();
  const existingIdx = db.employeeAttendance.findIndex(
    (r) => r.userId === userId && r.date === date,
  );

  if (input.action === 'checkout') {
    if (existingIdx === -1) {
      throw new Error('Anda belum melakukan absen masuk hari ini.');
    }
    const existing = db.employeeAttendance[existingIdx];
    if (existing.status !== 'Hadir') {
      throw new Error('Absen pulang hanya tersedia untuk status Hadir.');
    }
    const updated: EmployeeAttendanceRecord = {
      ...existing,
      checkOutTime: nowTime,
      note: input.note !== undefined ? input.note.trim() : existing.note,
      updatedAt: nowIso,
    };
    db.employeeAttendance[existingIdx] = updated;
    persistDb(db);
    return updated;
  }

  const targetStatus: EmployeeAttendanceStatus =
    input.action === 'checkin' ? 'Hadir' : input.status || 'Hadir';

  if (existingIdx !== -1) {
    const existing = db.employeeAttendance[existingIdx];
    const updated: EmployeeAttendanceRecord = {
      ...existing,
      status: targetStatus,
      checkInTime:
        targetStatus === 'Hadir' ? existing.checkInTime || nowTime : null,
      checkOutTime: targetStatus === 'Hadir' ? existing.checkOutTime : null,
      note: input.note !== undefined ? input.note.trim() : existing.note,
      updatedAt: nowIso,
    };
    db.employeeAttendance[existingIdx] = updated;
    persistDb(db);
    return updated;
  }

  const created: EmployeeAttendanceRecord = {
    id: crypto.randomUUID(),
    userId,
    date,
    status: targetStatus,
    checkInTime: targetStatus === 'Hadir' ? nowTime : null,
    checkOutTime: null,
    note: (input.note || '').trim(),
    updatedAt: nowIso,
  };
  db.employeeAttendance.push(created);
  persistDb(db);
  return created;
}

export function getEmployeeAttendanceRecap(filters?: {
  startDate?: string;
  endDate?: string;
  role?: string;
  status?: string;
  search?: string;
}): EmployeeAttendanceWithUser[] {
  const db = ensureDbLoaded();
  const userMap = new Map(db.users.map((u) => [u.id, u]));

  let joined: EmployeeAttendanceWithUser[] = db.employeeAttendance
    .map((rec) => {
      const user = userMap.get(rec.userId);
      if (!user) return null;
      return {
        ...rec,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role,
        userNip: user.nip,
        userPosition: user.position,
      };
    })
    .filter((item): item is EmployeeAttendanceWithUser => item !== null);

  if (filters?.startDate) {
    joined = joined.filter((r) => r.date >= filters.startDate!);
  }
  if (filters?.endDate) {
    joined = joined.filter((r) => r.date <= filters.endDate!);
  }
  if (filters?.role && filters.role !== 'ALL') {
    joined = joined.filter((r) => r.userRole === filters.role);
  }
  if (filters?.status && filters.status !== 'ALL') {
    joined = joined.filter((r) => r.status === filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    joined = joined.filter(
      (r) =>
        r.userName.toLowerCase().includes(q) ||
        r.userEmail.toLowerCase().includes(q) ||
        r.userNip.toLowerCase().includes(q) ||
        r.userPosition.toLowerCase().includes(q),
    );
  }

  return joined.sort(
    (a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt),
  );
}

export function getStudentAttendanceSheet(date: string, kelas?: string): Array<{
  student: Student;
  attendance: StudentAttendanceRecord | null;
}> {
  const db = ensureDbLoaded();
  const students = listStudents({ kelas });
  const recordMap = new Map(
    db.studentAttendance.filter((r) => r.date === date).map((r) => [r.studentId, r]),
  );
  return students.map((student) => ({
    student,
    attendance: recordMap.get(student.id) || null,
  }));
}

export function saveStudentAttendanceBatch(
  date: string,
  entries: Array<{ studentId: string; status: StudentAttendanceStatus; note?: string }>,
  actor: PublicUser,
): StudentAttendanceRecord[] {
  const db = ensureDbLoaded();
  const nowIso = new Date().toISOString();
  const validStudentIds = new Set(db.students.map((s) => s.id));
  const saved: StudentAttendanceRecord[] = [];

  for (const entry of entries) {
    if (!validStudentIds.has(entry.studentId)) continue;
    const idx = db.studentAttendance.findIndex(
      (r) => r.studentId === entry.studentId && r.date === date,
    );
    if (idx !== -1) {
      const updated: StudentAttendanceRecord = {
        ...db.studentAttendance[idx],
        status: entry.status,
        note: (entry.note || '').trim(),
        recordedById: actor.id,
        recordedByName: actor.name,
        updatedAt: nowIso,
      };
      db.studentAttendance[idx] = updated;
      saved.push(updated);
    } else {
      const created: StudentAttendanceRecord = {
        id: crypto.randomUUID(),
        studentId: entry.studentId,
        date,
        status: entry.status,
        note: (entry.note || '').trim(),
        recordedById: actor.id,
        recordedByName: actor.name,
        updatedAt: nowIso,
      };
      db.studentAttendance.push(created);
      saved.push(created);
    }
  }

  persistDb(db);
  return saved;
}

export function getStudentAttendanceRecap(filters?: {
  startDate?: string;
  endDate?: string;
  kelas?: string;
  status?: string;
  search?: string;
}): StudentAttendanceWithStudent[] {
  const db = ensureDbLoaded();
  const studentMap = new Map(db.students.map((s) => [s.id, s]));

  let joined: StudentAttendanceWithStudent[] = db.studentAttendance
    .map((rec) => {
      const student = studentMap.get(rec.studentId);
      if (!student) return null;
      return {
        ...rec,
        studentNis: student.nis,
        studentName: student.name,
        studentKelas: student.kelas,
      };
    })
    .filter((item): item is StudentAttendanceWithStudent => item !== null);

  if (filters?.startDate) {
    joined = joined.filter((r) => r.date >= filters.startDate!);
  }
  if (filters?.endDate) {
    joined = joined.filter((r) => r.date <= filters.endDate!);
  }
  if (filters?.kelas && filters.kelas !== 'ALL') {
    joined = joined.filter((r) => r.studentKelas === filters.kelas);
  }
  if (filters?.status && filters.status !== 'ALL') {
    joined = joined.filter((r) => r.status === filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    joined = joined.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.studentNis.toLowerCase().includes(q) ||
        r.studentKelas.toLowerCase().includes(q),
    );
  }

  return joined.sort(
    (a, b) => b.date.localeCompare(a.date) || a.studentKelas.localeCompare(b.studentKelas),
  );
}

export function getDashboardSummary(user: PublicUser): DashboardSummary {
  const db = ensureDbLoaded();
  const today = getTodayDateString();
  const myTodayAttendance =
    db.employeeAttendance.find((r) => r.userId === user.id && r.date === today) || null;

  const todayEmp = db.employeeAttendance.filter((r) => r.date === today);
  const empHadir = todayEmp.filter((r) => r.status === 'Hadir').length;
  const empIzin = todayEmp.filter((r) => r.status === 'Izin').length;
  const empSakit = todayEmp.filter((r) => r.status === 'Sakit').length;
  const empBelumAbsen = Math.max(0, db.users.length - todayEmp.length);

  const todayStud = db.studentAttendance.filter((r) => r.date === today);
  const studHadir = todayStud.filter((r) => r.status === 'Hadir').length;
  const studIzin = todayStud.filter((r) => r.status === 'Izin').length;
  const studSakit = todayStud.filter((r) => r.status === 'Sakit').length;
  const studAlpa = todayStud.filter((r) => r.status === 'Alpa').length;
  const studBelum = Math.max(0, db.students.length - todayStud.length);

  const recentEmployeeLogs =
    user.role === 'admin'
      ? getEmployeeAttendanceRecap({ startDate: today, endDate: today }).slice(0, 8)
      : [];

  const classesMap = new Map<
    string,
    { kelas: string; total: number; hadir: number; izin: number; sakit: number; alpa: number }
  >();
  const studRecMap = new Map(todayStud.map((r) => [r.studentId, r.status]));

  for (const s of db.students) {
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
    totalUsers: db.users.length,
    totalStudents: db.students.length,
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
