import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../shared/types';

const ROUTE_TITLES: Record<string, string> = {
  '/app': 'Dashboard',
  '/app/absensi-karyawan': 'Absensi Karyawan',
  '/app/absensi-siswa': 'Absensi Siswa',
  '/app/rekap-karyawan': 'Rekap Absensi Karyawan',
  '/app/rekap-siswa': 'Rekap Absensi Siswa',
  '/app/data-siswa': 'Data Siswa',
  '/app/users': 'User Management',
};

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [recapOpen, setRecapOpen] = useState(
    location.pathname.startsWith('/app/rekap'),
  );
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const isGuru = user.role === 'guru';
  const canAccessStudents = isAdmin || isGuru;
  const currentTitle = ROUTE_TITLES[location.pathname] || 'Dashboard';

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-red-50 text-red-800 font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
    }`;

  const subLinkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-lg py-2 pl-10 pr-3 text-sm transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-red-50 font-semibold text-red-800'
        : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="text-base font-extrabold tracking-tight text-slate-950 whitespace-nowrap"
          >
            SMK Prima Unggul
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 px-5 py-3.5">
          <p className="truncate text-sm font-bold text-slate-900">{user.name}</p>
          <p className="mt-0.5 text-xs font-medium text-red-700">{ROLE_LABELS[user.role]}</p>
        </div>

        <nav aria-label="Menu utama" className="space-y-1 p-3">
          <NavLink
            to="/app"
            end
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/app/absensi-karyawan"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Absensi Karyawan</span>
          </NavLink>

          {canAccessStudents && (
            <NavLink
              to="/app/absensi-siswa"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Absensi Siswa</span>
            </NavLink>
          )}

          {canAccessStudents && (
            <div>
              <button
                type="button"
                onClick={() => setRecapOpen((prev) => !prev)}
                aria-expanded={recapOpen}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  location.pathname.startsWith('/app/rekap')
                    ? 'text-red-800 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
              >
                <span className="flex items-center gap-3">
                  <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Rekap Absensi</span>
                </span>
                {recapOpen ? (
                  <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
              </button>

              {recapOpen && (
                <div className="mt-1 space-y-1">
                  {isAdmin && (
                    <NavLink
                      to="/app/rekap-karyawan"
                      onClick={() => setMobileOpen(false)}
                      className={subLinkClass}
                    >
                      Absensi Karyawan
                    </NavLink>
                  )}
                  <NavLink
                    to="/app/rekap-siswa"
                    onClick={() => setMobileOpen(false)}
                    className={subLinkClass}
                  >
                    Absensi Siswa
                  </NavLink>
                </div>
              )}
            </div>
          )}

          {isAdmin && (
            <>
              <NavLink
                to="/app/data-siswa"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Data Siswa</span>
              </NavLink>

              <NavLink
                to="/app/users"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>User Management</span>
              </NavLink>
            </>
          )}
        </nav>
      </div>

      <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
        <p className="font-semibold text-slate-700">SMK Prima Unggul</p>
        <p className="mt-0.5">Portal Absensi Terpadu</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-[264px] shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[264px] max-w-[85vw] border-r border-slate-200 bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar with Logout on top-right */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu samping"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline">SMK Prima Unggul</span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-bold text-slate-950">{currentTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden text-right text-xs sm:block">
              <span className="font-semibold text-slate-800">{user.name}</span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-500">{ROLE_LABELS[user.role]}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{loggingOut ? 'Keluar...' : 'Logout'}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
