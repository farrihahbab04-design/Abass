export type UserRole = 'admin' | 'guru' | 'tenaga_kependidikan';

export type EmployeeAttendanceStatus = 'Hadir' | 'Izin' | 'Sakit';
export type StudentAttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  nip: string;
  position: string;
  createdAt: string;
}

export interface Student {
  id: string;
  nis: string;
  name: string;
  kelas: string;
  createdAt: string;
}

export interface EmployeeAttendanceRecord {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  status: EmployeeAttendanceStatus;
  checkInTime: string | null; // HH:mm:ss
  checkOutTime: string | null; // HH:mm:ss
  note: string;
  updatedAt: string;
}

export interface EmployeeAttendanceWithUser extends EmployeeAttendanceRecord {
  userName: string;
  userEmail: string;
  userRole: UserRole;
  userNip: string;
  userPosition: string;
}

export interface StudentAttendanceRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: StudentAttendanceStatus;
  note: string;
  recordedById: string;
  recordedByName: string;
  updatedAt: string;
}

export interface StudentAttendanceWithStudent extends StudentAttendanceRecord {
  studentNis: string;
  studentName: string;
  studentKelas: string;
}

export interface DashboardSummary {
  today: string;
  totalUsers: number;
  totalStudents: number;
  myTodayAttendance: EmployeeAttendanceRecord | null;
  employeeTodayStats: {
    hadir: number;
    izin: number;
    sakit: number;
    belumAbsen: number;
  };
  studentTodayStats: {
    hadir: number;
    izin: number;
    sakit: number;
    alpa: number;
    belumDiabsen: number;
  };
  recentEmployeeLogs: EmployeeAttendanceWithUser[];
  classBreakdown: Array<{
    kelas: string;
    total: number;
    hadir: number;
    izin: number;
    sakit: number;
    alpa: number;
  }>;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  guru: 'Guru',
  tenaga_kependidikan: 'Tenaga Kependidikan',
};

export const SMK_MAJORS = [
  {
    code: 'TKJ',
    name: 'Teknik Komputer dan Jaringan',
    field: 'Teknologi Informasi & Komunikasi',
    summary:
      'Merancang, menginstalasi, serta mengamankan infrastruktur jaringan fiber optik, server cloud, dan sistem administrasi mikrotik bersertifikasi industri.',
  },
  {
    code: 'DKV',
    name: 'Desain Komunikasi Visual',
    field: 'Seni & Ekonomi Kreatif',
    summary:
      'Mengembangkan identitas merek, ilustrasi editorial, fotografi komersial, serta desain antarmuka digital berbasis standar studio kreatif.',
  },
  {
    code: 'AK',
    name: 'Akuntansi',
    field: 'Bisnis & Manajemen',
    summary:
      'Menguasai penyusunan laporan keuangan perusahaan, perpajakan digital, audit internal, dan perangkat lunak akuntansi terpadu.',
  },
  {
    code: 'BC',
    name: 'Broadcasting & Perfilman',
    field: 'Seni & Ekonomi Kreatif',
    summary:
      'Memproduksi siaran berita, sinematografi, tata kamera, penyutradaraan, hingga pascaproduksi audio-video untuk industri penyiaran modern.',
  },
  {
    code: 'MPLB',
    name: 'Manajemen Perkantoran & Layanan Bisnis',
    field: 'Bisnis & Manajemen',
    summary:
      'Mengelola tata kelola perkantoran digital, korespondensi eksekutif, kearsipan elektronik, serta pelayanan prima korporasi.',
  },
  {
    code: 'BD',
    name: 'Bisnis Digital',
    field: 'Bisnis & Manajemen',
    summary:
      'Membangun strategi pemasaran digital, analisis performa e-commerce, optimasi kampanye produk, dan kewirausahaan berbasis data.',
  },
] as const;
