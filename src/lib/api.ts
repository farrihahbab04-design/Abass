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
} from '../shared/types';

const TOKEN_KEY = 'smk_prima_unggul_token';

export function getStoredToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init?.headers || {});
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  const rawText = await res.text();
  let data: Record<string, unknown> = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      // Non-JSON response (e.g. hosting 404/502 page)
    }
  }
  if (!res.ok) {
    if (typeof data.error === 'string' && data.error) {
      throw new Error(data.error);
    }
    if (res.status === 404) {
      throw new Error('Endpoint API (/api) tidak ditemukan di server. Pastikan serverless API dan environment variables Supabase sudah aktif.');
    }
    throw new Error(`Terjadi kesalahan pada server (HTTP ${res.status}).`);
  }
  return data as T;
}

export const api = {
  authStatus: () => request<{ hasUsers: boolean; user: PublicUser | null }>('/api/auth/status'),

  registerFirstAdmin: async (payload: {
    name: string;
    email: string;
    password: string;
    nip?: string;
    position?: string;
  }) => {
    const res = await request<{ user: PublicUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    return res.user;
  },

  login: async (payload: { email: string; password: string }) => {
    const res = await request<{ user: PublicUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    return res.user;
  },

  logout: async () => {
    try {
      await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken(null);
    }
  },

  getDashboard: () => request<DashboardSummary>('/api/dashboard'),

  getMyEmployeeAttendance: () =>
    request<{
      today: string;
      todayRecord: EmployeeAttendanceRecord | null;
      history: EmployeeAttendanceRecord[];
    }>('/api/attendance/employees/me'),

  submitMyEmployeeAttendance: (payload: {
    action: 'checkin' | 'checkout' | 'status';
    status?: EmployeeAttendanceStatus;
    note?: string;
    date?: string;
  }) =>
    request<{ record: EmployeeAttendanceRecord }>('/api/attendance/employees/me', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getEmployeeRecap: (params?: {
    startDate?: string;
    endDate?: string;
    role?: string;
    status?: string;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.startDate) qs.set('startDate', params.startDate);
    if (params?.endDate) qs.set('endDate', params.endDate);
    if (params?.role) qs.set('role', params.role);
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ records: EmployeeAttendanceWithUser[] }>(`/api/attendance/employees${suffix}`);
  },

  getStudents: (params?: { kelas?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.kelas) qs.set('kelas', params.kelas);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ students: Student[] }>(`/api/students${suffix}`);
  },

  createStudent: (payload: { nis: string; name: string; kelas: string }) =>
    request<{ student: Student }>('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStudent: (id: string, payload: { nis?: string; name?: string; kelas?: string }) =>
    request<{ student: Student }>(`/api/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteStudent: (id: string) =>
    request<{ ok: boolean }>(`/api/students/${id}`, {
      method: 'DELETE',
    }),

  getStudentAttendanceSheet: (date: string, kelas?: string) => {
    const qs = new URLSearchParams({ date });
    if (kelas) qs.set('kelas', kelas);
    return request<{
      date: string;
      items: Array<{ student: Student; attendance: StudentAttendanceRecord | null }>;
    }>(`/api/attendance/students?${qs.toString()}`);
  },

  saveStudentAttendanceBatch: (
    date: string,
    records: Array<{ studentId: string; status: StudentAttendanceStatus; note?: string }>,
  ) =>
    request<{ savedCount: number; records: StudentAttendanceRecord[] }>('/api/attendance/students', {
      method: 'POST',
      body: JSON.stringify({ date, records }),
    }),

  getStudentRecap: (params?: {
    startDate?: string;
    endDate?: string;
    kelas?: string;
    status?: string;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.startDate) qs.set('startDate', params.startDate);
    if (params?.endDate) qs.set('endDate', params.endDate);
    if (params?.kelas) qs.set('kelas', params.kelas);
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ records: StudentAttendanceWithStudent[] }>(
      `/api/attendance/students/recap${suffix}`,
    );
  },

  getUsers: () => request<{ users: PublicUser[] }>('/api/users'),

  createUser: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    nip?: string;
    position?: string;
  }) =>
    request<{ user: PublicUser }>('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (
    id: string,
    payload: {
      name?: string;
      email?: string;
      role?: UserRole;
      nip?: string;
      position?: string;
      password?: string;
    },
  ) =>
    request<{ user: PublicUser }>(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteUser: (id: string) =>
    request<{ ok: boolean }>(`/api/users/${id}`, {
      method: 'DELETE',
    }),
};

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (cell: string | number) => {
    const s = String(cell ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvContent = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
