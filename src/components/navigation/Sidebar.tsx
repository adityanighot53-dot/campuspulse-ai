import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Radio } from 'lucide-react';
import { useAuth } from '@/hooks';
import { cn } from '@/utils';
import { getVisibleNavItems } from './navConfig';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  isSupabaseConfigured: boolean;
}

const SECTION_TITLES: Record<'student' | 'operations' | 'account', string> = {
  student: 'Student Workspace',
  operations: 'Operations & AI',
  account: 'Authentication',
};

export function Sidebar({
  collapsed,
  onToggleCollapse,
  isSupabaseConfigured,
}: SidebarProps) {
  const { user, isAuthenticated } = useAuth();
  const visibleItems = getVisibleNavItems(user?.role, isAuthenticated, isSupabaseConfigured);
  const sections: Array<'student' | 'operations' | 'account'> = [
    'student',
    'operations',
    'account',
  ];

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={cn(
        'hidden lg:flex lg:flex-col lg:shrink-0 border-r border-slate-800/80 bg-[#081022]/95 backdrop-blur-xl transition-all duration-200',
        collapsed ? 'lg:w-20' : 'lg:w-68',
      )}
    >
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950 shadow-lg shadow-cyan-500/20">
            <Radio className="h-5 w-5" aria-hidden="true" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold tracking-tight text-white">
                CampusPulse <span className="text-cyan-400">AI</span>
              </p>
              <p className="truncate text-[11px] text-slate-400">Issue Intelligence</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition-colors hover:border-cyan-500/40 hover:text-cyan-300 cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Main routes">
        {sections.map((section) => {
          const items = visibleItems.filter((item) => item.section === section);
          if (items.length === 0) return null;

          return (
            <div key={section}>
              {!collapsed && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  {SECTION_TITLES[section]}
                </p>
              )}
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id}>
                      <NavLink
                        to={item.path}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                            collapsed && 'justify-center px-2',
                            isActive
                              ? 'border border-cyan-500/30 bg-gradient-to-r from-cyan-500/15 to-teal-500/10 text-cyan-200 shadow-sm shadow-cyan-500/10'
                              : 'border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              aria-hidden="true"
                              className={cn(
                                'h-4.5 w-4.5 shrink-0 transition-colors',
                                isActive
                                  ? 'text-cyan-300'
                                  : 'text-slate-400 group-hover:text-cyan-300',
                              )}
                            />
                            {!collapsed && (
                              <>
                                <span className="flex-1 truncate">{item.label}</span>
                                {item.badge && (
                                  <span className="rounded-md border border-teal-500/30 bg-teal-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-300">
                                    {item.badge}
                                  </span>
                                )}
                              </>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-slate-800/80 p-3">
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl border border-slate-800/90 bg-slate-900/70 px-3 py-2.5',
            collapsed && 'justify-center px-2',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'h-2 w-2 shrink-0 rounded-full',
              isSupabaseConfigured
                ? 'bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.75)]'
                : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]',
            )}
          />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-200">
                {isSupabaseConfigured ? 'Supabase Connected' : 'Supabase Unconfigured'}
              </p>
              <p className="truncate font-mono text-[10px] text-slate-400">
                {isAuthenticated && user
                  ? `Role: ${user.role.toUpperCase()}`
                  : isSupabaseConfigured
                    ? 'Sign in required'
                    : 'Set .env.local keys'}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
