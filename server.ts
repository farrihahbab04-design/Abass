import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { db, signSessionToken, verifySessionAndGetUser } from './src/server/db.ts';
import type {
  EmployeeAttendanceStatus,
  PublicUser,
  StudentAttendanceStatus,
  UserRole,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const COOKIE_NAME = 'smk_session';

interface AuthenticatedRequest extends Request {
  authUser?: PublicUser;
}

function parseCookies(headerValue?: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!headerValue) return cookies;
  for (const part of headerValue.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME] || null;
}

function setSessionCookie(res: Response, token: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  const flags = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${60 * 60 * 24 * 7}`,
  ];
  if (isProd) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  );
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan login kembali.' });
      return;
    }
    const user = await verifySessionAndGetUser(token);
    if (!user) {
      res.status(401).json({ error: 'Sesi telah kedaluwarsa. Silakan login kembali.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal memverifikasi sesi.';
    res.status(500).json({ error: msg });
  }
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Belum terautentikasi.' });
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'Anda tidak memiliki hak akses untuk fitur ini.' });
      return;
    }
    next();
  };
}

function isValidRole(value: unknown): value is UserRole {
  return value === 'admin' || value === 'guru' || value === 'tenaga_kependidikan';
}

function isValidEmployeeStatus(value: unknown): value is EmployeeAttendanceStatus {
  return value === 'Hadir' || value === 'Izin' || value === 'Sakit';
}

function isValidStudentStatus(value: unknown): value is StudentAttendanceStatus {
  return value === 'Hadir' || value === 'Izin' || value === 'Sakit' || value === 'Alpa';
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Auth status & bootstrap check
  app.get('/api/auth/status', async (req: Request, res: Response) => {
    try {
      const token = extractToken(req);
      const [hasUsers, user] = await Promise.all([
        db.hasAnyUsers(),
        token ? verifySessionAndGetUser(token) : Promise.resolve(null),
      ]);
      res.json({ hasUsers, user });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memeriksa status autentikasi.';
      res.status(500).json({ error: msg });
    }
  });

  // First user registration (becomes Admin automatically)
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { name, email, password, nip, position } = req.body ?? {};
      if (!name || typeof name !== 'string' || name.trim().length < 2) {
        res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
        return;
      }
      if (!email || typeof email !== 'string' || !email.includes('@')) {
        res.status(400).json({ error: 'Format email tidak valid.' });
        return;
      }
      if (!password || typeof password !== 'string' || password.length < 6) {
        res.status(400).json({ error: 'Password minimal 6 karakter.' });
        return;
      }
      const user = await db.registerFirstAdmin({ name, email, password, nip, position });
      const token = signSessionToken(user.id);
      setSessionCookie(res, token);
      res.status(201).json({ user, token });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat akun.';
      res.status(403).json({ error: msg });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {};
      if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
        res.status(400).json({ error: 'Email dan password wajib diisi.' });
        return;
      }
      const user = await db.authenticateUser(email, password);
      if (!user) {
        res.status(401).json({ error: 'Email atau password tidak sesuai.' });
        return;
      }
      const token = signSessionToken(user.id);
      setSessionCookie(res, token);
      res.json({ user, token });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal login.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // Dashboard summary
  app.get('/api/dashboard', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      res.json(await db.getDashboardSummary(req.authUser!));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat dashboard.';
      res.status(500).json({ error: msg });
    }
  });

  // Self employee attendance (all roles)
  app.get(
    '/api/attendance/employees/me',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        res.json(await db.getMyEmployeeAttendance(req.authUser!.id));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat absensi pribadi.';
        res.status(500).json({ error: msg });
      }
    },
  );

  app.post(
    '/api/attendance/employees/me',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { action, status, note, date } = req.body ?? {};
        if (action !== 'checkin' && action !== 'checkout' && action !== 'status') {
          res.status(400).json({ error: 'Aksi absensi tidak valid.' });
          return;
        }
        if (status !== undefined && !isValidEmployeeStatus(status)) {
          res.status(400).json({ error: 'Status absensi karyawan tidak valid.' });
          return;
        }
        const record = await db.submitMyEmployeeAttendance(req.authUser!.id, {
          action,
          status,
          note,
          date,
        });
        res.json({ record });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan absensi.';
        res.status(400).json({ error: msg });
      }
    },
  );

  // Employee attendance recap (Admin only)
  app.get(
    '/api/attendance/employees',
    requireAuth,
    requireRoles('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const records = await db.getEmployeeAttendanceRecap({
          startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
          endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
          role: typeof req.query.role === 'string' ? req.query.role : undefined,
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          search: typeof req.query.search === 'string' ? req.query.search : undefined,
        });
        res.json({ records });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat rekap karyawan.';
        res.status(500).json({ error: msg });
      }
    },
  );

  // Students CRUD (Read: admin & guru; Write: admin only)
  app.get(
    '/api/students',
    requireAuth,
    requireRoles('admin', 'guru'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const students = await db.listStudents({
          kelas: typeof req.query.kelas === 'string' ? req.query.kelas : undefined,
          search: typeof req.query.search === 'string' ? req.query.search : undefined,
        });
        res.json({ students });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat data siswa.';
        res.status(500).json({ error: msg });
      }
    },
  );

  app.post(
    '/api/students',
    requireAuth,
    requireRoles('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { nis, name, kelas } = req.body ?? {};
        if (
          !nis ||
          typeof nis !== 'string' ||
          !name ||
          typeof name !== 'string' ||
          !kelas ||
          typeof kelas !== 'string'
        ) {
          res.status(400).json({ error: 'NIS, nama siswa, dan kelas wajib diisi.' });
          return;
        }
        const student = await db.createStudent({ nis, name, kelas });
        res.status(201).json({ student });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menambahkan siswa.';
        res.status(400).json({ error: msg });
      }
    },
  );

  app.patch(
    '/api/students/:id',
    requireAuth,
    requireRoles('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { nis, name, kelas } = req.body ?? {};
        const student = await db.updateStudent(req.params.id, { nis, name, kelas });
        res.json({ student });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memperbarui data siswa.';
        res.status(400).json({ error: msg });
      }
    },
  );

  app.delete(
    '/api/students/:id',
    requireAuth,
    requireRoles('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        await db.deleteStudent(req.params.id);
        res.json({ ok: true });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menghapus data siswa.';
        res.status(400).json({ error: msg });
      }
    },
  );

  // Student attendance sheet & recap (admin & guru)
  app.get(
    '/api/attendance/students',
    requireAuth,
    requireRoles('admin', 'guru'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const date =
          typeof req.query.date === 'string' && req.query.date
            ? req.query.date
            : new Date().toISOString().slice(0, 10);
        const kelas = typeof req.query.kelas === 'string' ? req.query.kelas : undefined;
        const items = await db.getStudentAttendanceSheet(date, kelas);
        res.json({ date, items });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat lembar absensi siswa.';
        res.status(500).json({ error: msg });
      }
    },
  );

  app.post(
    '/api/attendance/students',
    requireAuth,
    requireRoles('admin', 'guru'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { date, records } = req.body ?? {};
        if (!date || typeof date !== 'string' || !Array.isArray(records)) {
          res.status(400).json({ error: 'Tanggal dan daftar absensi siswa wajib diisi.' });
          return;
        }
        const validEntries: Array<{
          studentId: string;
          status: StudentAttendanceStatus;
          note?: string;
        }> = [];
        for (const item of records) {
          if (item && typeof item.studentId === 'string' && isValidStudentStatus(item.status)) {
            validEntries.push({
              studentId: item.studentId,
              status: item.status,
              note: typeof item.note === 'string' ? item.note : '',
            });
          }
        }
        const saved = await db.saveStudentAttendanceBatch(date, validEntries, req.authUser!);
        res.json({ savedCount: saved.length, records: saved });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan absensi siswa.';
        res.status(400).json({ error: msg });
      }
    },
  );

  app.get(
    '/api/attendance/students/recap',
    requireAuth,
    requireRoles('admin', 'guru'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const records = await db.getStudentAttendanceRecap({
          startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
          endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
          kelas: typeof req.query.kelas === 'string' ? req.query.kelas : undefined,
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          search: typeof req.query.search === 'string' ? req.query.search : undefined,
        });
        res.json({ records });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat rekap absensi siswa.';
        res.status(500).json({ error: msg });
      }
    },
  );

  // User Management (Admin only - synced with Supabase Auth & supports hard delete)
  app.get(
    '/api/users',
    requireAuth,
    requireRoles('admin'),
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        res.json({ users: await db.listUsers() });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat daftar user.';
        res.status(500).json({ error: msg });
      }
    },
  );

  app.post(
    '/api/users',
    requireAuth,
    requireRoles('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { name, email, password, role, nip, position } = req.body ?? {};
        if (!name || typeof name !== 'string' || name.trim().length < 2) {
          res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
          return;
        }
        if (!email || typeof email !== 'string' || !email.includes('@')) {
          res.status(400).json({ error: 'Format email tidak valid.' });
          return;
        }
        if (!password || typeof password !== 'string' || password.length < 6) {
          res.status(400).json({ error: 'Password minimal 6 karakter.' });
          return;
        }
        if (!isValidRole(role)) {
          res.status(400).json({ error: 'Peran pengguna tidak valid.' });
          return;
        }
        const user = await db.createUserByAdmin({ name, email, password, role, nip, position });
        res.status(201).json({ user });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal membuat pengguna.';
        res.status(400).json({ error: msg });
      }
    },
  );

  app.patch(
    '/api/users/:id',
    requireAuth,
    requireRoles('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const { name, email, role, nip, position, password } = req.body ?? {};
        if (role !== undefined && !isValidRole(role)) {
          res.status(400).json({ error: 'Peran pengguna tidak valid.' });
          return;
        }
        if (
          password !== undefined &&
          typeof password === 'string' &&
          password.length > 0 &&
          password.length < 6
        ) {
          res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
          return;
        }
        const user = await db.updateUserByAdmin(req.params.id, {
          name,
          email,
          role,
          nip,
          position,
          password,
        });
        res.json({ user });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memperbarui data pengguna.';
        res.status(400).json({ error: msg });
      }
    },
  );

  app.delete(
    '/api/users/:id',
    requireAuth,
    requireRoles('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        await db.hardDeleteUserByAdmin(req.params.id, req.authUser!.id);
        res.json({ ok: true });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menghapus pengguna.';
        res.status(400).json({ error: msg });
      }
    },
  );

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `SMK Prima Unggul server running on http://0.0.0.0:${PORT} (${
        db.isSupabaseActive() ? 'Supabase PostgreSQL' : 'Local Store'
      })`,
    );
  });
}

startServer();
