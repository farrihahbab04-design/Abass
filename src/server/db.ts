import crypto from 'crypto';
import type {
  EmployeeAttendanceStatus,
  PublicUser,
  StudentAttendanceStatus,
  UserRole,
} from '../shared/types.ts';
import * as localStore from './store.ts';
import {
  isSupabaseConfigured,
  sbAuthenticateUser,
  sbCreateStudent,
  sbCreateUserByAdmin,
  sbDeleteStudent,
  sbGetDashboardSummary,
  sbGetEmployeeAttendanceRecap,
  sbGetMyEmployeeAttendance,
  sbGetStudentAttendanceRecap,
  sbGetStudentAttendanceSheet,
  sbGetUserById,
  sbHardDeleteUserByAdmin,
  sbHasAnyUsers,
  sbListStudents,
  sbListUsers,
  sbRegisterFirstAdmin,
  sbSaveStudentAttendanceBatch,
  sbSubmitMyEmployeeAttendance,
  sbUpdateStudent,
  sbUpdateUserByAdmin,
} from './supabaseStore.ts';

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(process.cwd() + ':smk-prima-unggul-secret').digest('hex');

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

export async function verifySessionAndGetUser(token: string): Promise<PublicUser | null> {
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
    return await db.getUserById(decoded.sub);
  } catch {
    return null;
  }
}

export const db = {
  isSupabaseActive: () => isSupabaseConfigured(),

  hasAnyUsers: async () =>
    isSupabaseConfigured() ? sbHasAnyUsers() : localStore.hasAnyUsers(),

  getUserById: async (id: string) =>
    isSupabaseConfigured() ? sbGetUserById(id) : localStore.getUserById(id),

  registerFirstAdmin: async (input: {
    name: string;
    email: string;
    password: string;
    nip?: string;
    position?: string;
  }) =>
    isSupabaseConfigured()
      ? sbRegisterFirstAdmin(input)
      : localStore.registerFirstAdmin(input),

  authenticateUser: async (email: string, password: string) =>
    isSupabaseConfigured()
      ? sbAuthenticateUser(email, password)
      : localStore.authenticateUser(email, password),

  listUsers: async () =>
    isSupabaseConfigured() ? sbListUsers() : localStore.listUsers(),

  createUserByAdmin: async (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    nip?: string;
    position?: string;
  }) =>
    isSupabaseConfigured()
      ? sbCreateUserByAdmin(input)
      : localStore.createUserByAdmin(input),

  updateUserByAdmin: async (
    id: string,
    input: {
      name?: string;
      email?: string;
      role?: UserRole;
      nip?: string;
      position?: string;
      password?: string;
    },
  ) =>
    isSupabaseConfigured()
      ? sbUpdateUserByAdmin(id, input)
      : localStore.updateUserByAdmin(id, input),

  hardDeleteUserByAdmin: async (id: string, actingAdminId: string) =>
    isSupabaseConfigured()
      ? sbHardDeleteUserByAdmin(id, actingAdminId)
      : localStore.hardDeleteUserByAdmin(id, actingAdminId),

  listStudents: async (filters?: { kelas?: string; search?: string }) =>
    isSupabaseConfigured() ? sbListStudents(filters) : localStore.listStudents(filters),

  createStudent: async (input: { nis: string; name: string; kelas: string }) =>
    isSupabaseConfigured() ? sbCreateStudent(input) : localStore.createStudent(input),

  updateStudent: async (id: string, input: { nis?: string; name?: string; kelas?: string }) =>
    isSupabaseConfigured() ? sbUpdateStudent(id, input) : localStore.updateStudent(id, input),

  deleteStudent: async (id: string) =>
    isSupabaseConfigured() ? sbDeleteStudent(id) : localStore.deleteStudent(id),

  getMyEmployeeAttendance: async (userId: string) =>
    isSupabaseConfigured()
      ? sbGetMyEmployeeAttendance(userId)
      : localStore.getMyEmployeeAttendance(userId),

  submitMyEmployeeAttendance: async (
    userId: string,
    input: {
      action: 'checkin' | 'checkout' | 'status';
      status?: EmployeeAttendanceStatus;
      note?: string;
      date?: string;
    },
  ) =>
    isSupabaseConfigured()
      ? sbSubmitMyEmployeeAttendance(userId, input)
      : localStore.submitMyEmployeeAttendance(userId, input),

  getEmployeeAttendanceRecap: async (filters?: {
    startDate?: string;
    endDate?: string;
    role?: string;
    status?: string;
    search?: string;
  }) =>
    isSupabaseConfigured()
      ? sbGetEmployeeAttendanceRecap(filters)
      : localStore.getEmployeeAttendanceRecap(filters),

  getStudentAttendanceSheet: async (date: string, kelas?: string) =>
    isSupabaseConfigured()
      ? sbGetStudentAttendanceSheet(date, kelas)
      : localStore.getStudentAttendanceSheet(date, kelas),

  saveStudentAttendanceBatch: async (
    date: string,
    entries: Array<{ studentId: string; status: StudentAttendanceStatus; note?: string }>,
    actor: PublicUser,
  ) =>
    isSupabaseConfigured()
      ? sbSaveStudentAttendanceBatch(date, entries, actor)
      : localStore.saveStudentAttendanceBatch(date, entries, actor),

  getStudentAttendanceRecap: async (filters?: {
    startDate?: string;
    endDate?: string;
    kelas?: string;
    status?: string;
    search?: string;
  }) =>
    isSupabaseConfigured()
      ? sbGetStudentAttendanceRecap(filters)
      : localStore.getStudentAttendanceRecap(filters),

  getDashboardSummary: async (user: PublicUser) =>
    isSupabaseConfigured()
      ? sbGetDashboardSummary(user)
      : localStore.getDashboardSummary(user),
};
