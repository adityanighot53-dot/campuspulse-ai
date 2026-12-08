import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Menu,
  Plus,
  Search,
  UserCircle2,
  X,
} from 'lucide-react';
import { useAuth, useIssues } from '@/hooks';
import { APP_ROUTES, formatRelativeTime } from '@/utils';
import { Badge, Button } from '../ui';

interface TopNavProps {
  onOpenMobileMenu: () => void;
  mobileMenuOpen: boolean;
}

export function TopNav({ onOpenMobileMenu, mobileMenuOpen }: TopNavProps) {
  const { user, isAuthenticated, isConfigured, isAdmin, isStaff, signOut } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const alertsRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  const { issues: liveIssues } = useIssues(
    isAuthenticated
      ? isAdmin || isStaff
        ? isStaff && !isAdmin && user?.department_id
          ? { departmentId: user.department_id }
          : undefined
        : user
          ? { reporterId: user.id }
          : undefined
      : undefined,
    isAuthenticated,
  );

  const activeAlerts = liveIssues
    .filter((item) => item.status !== 'closed')
    .slice(0, 5);

  useEffect(() => {
    if (!alertsOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAlertsOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [alertsOpen]);

  const handleQuickSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed || (!isAuthenticated && isConfigured)) return;
    const searchTarget =
      isAdmin || isStaff ? APP_ROUTES.ADMIN_DASHBOARD : APP_ROUTES.MY_COMPLAINTS;
    navigate(`${searchTarget}?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-800/80 bg-[#060c1a]/85 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-300 transition-colors hover:border-cyan-500/40 hover:text-white lg:hidden cursor-pointer"
        >
          <Menu className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        {isAuthenticated || !isConfigured ? (
          <form onSubmit={handleQuickSearch} className="relative hidden w-full max-w-md sm:block">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search ticket code, building, or issue keyword..."
              aria-label="Search campus issues"
              className="h-9 w-full rounded-xl border border-slate-800 bg-slate-900/75 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-cyan-500/50 focus:bg-slate-900 focus:outline-none"
            />
          </form>
        ) : (
          <p className="hidden text-xs font-medium text-slate-400 sm:block">
            CampusPulse AI · Role-Secured Operations Platform
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <Badge tone={isConfigured ? 'teal' : 'amber'} dot className="hidden md:inline-flex">
          {isConfigured ? 'Supabase Live' : 'Setup Pending'}
        </Badge>

        {(isAuthenticated || !isConfigured) && (
          <>
            <Link to={APP_ROUTES.REPORT_ISSUE}>
              <Button size="sm" icon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}>
                <span className="hidden sm:inline">Report Issue</span>
                <span className="sm:hidden">Report</span>
              </Button>
            </Link>

            <div className="relative" ref={alertsRef}>
              <button
                type="button"
                onClick={() => setAlertsOpen((prev) => !prev)}
                aria-label="Toggle live complaint alerts"
                aria-expanded={alertsOpen}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/75 text-slate-300 transition-colors hover:border-cyan-500/40 hover:text-white cursor-pointer"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {activeAlerts.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-cyan-400"
                  />
                )}
              </button>

              {alertsOpen && (
                <div
                  role="region"
                  aria-label="Recent live complaint alerts"
                  className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-800 bg-[#0b1426] p-3 shadow-2xl"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Live Complaint Activity
                    </p>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      aria-label="Close alerts"
                      className="rounded-md p-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {activeAlerts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      No active complaint alerts in your authorized feed.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {activeAlerts.map((item) => (
                        <li key={item.id}>
                          <Link
                            to={
                              isAdmin || isStaff
                                ? APP_ROUTES.ADMIN_DASHBOARD
                                : APP_ROUTES.MY_COMPLAINTS
                            }
                            onClick={() => setAlertsOpen(false)}
                            className="block rounded-xl border border-slate-800/70 bg-slate-950/60 px-3 py-2 text-xs transition-colors hover:border-cyan-500/40"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-cyan-300">{item.ticket_code}</span>
                              <span className="font-mono text-[10px] text-slate-500">
                                {formatRelativeTime(item.updated_at)}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate font-medium text-slate-100">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {item.location_building} · {item.status}
                            </p>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {isAuthenticated && user ? (
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/75 py-1 pr-1.5 pl-2.5">
            <UserCircle2 className="h-4.5 w-4.5 text-cyan-300" aria-hidden="true" />
            <div className="hidden text-left md:block">
              <p className="max-w-28 truncate text-xs font-medium text-slate-100">
                {user.full_name}
              </p>
              <p className="font-mono text-[10px] uppercase text-cyan-400">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <Link to={APP_ROUTES.LOGIN}>
            <Button variant="secondary" size="sm">
              Sign In
            </Button>
          </Link>
        )}
      </div>
    </header>
  );
}
