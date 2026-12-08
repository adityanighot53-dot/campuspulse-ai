import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { Radio, X } from 'lucide-react';
import { useAuth } from '@/hooks';
import { cn } from '@/utils';
import { getVisibleNavItems } from './navConfig';

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MobileNavDrawer({ open, onClose }: MobileNavDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const { user, isAuthenticated, isConfigured } = useAuth();
  const visibleItems = getVisibleNavItems(user?.role, isAuthenticated, isConfigured);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation drawer"
    >
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <nav
        aria-label="Mobile primary navigation"
        className="relative z-10 flex h-full w-76 max-w-[82dvw] flex-col border-r border-slate-800 bg-[#081022] shadow-2xl"
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950">
              <Radio className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="font-display text-sm font-bold text-white">
              CampusPulse <span className="text-cyan-400">AI</span>
            </span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:border-cyan-500/40 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="flex-1 space-y-1 overflow-y-auto p-3">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <NavLink
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'border border-cyan-500/30 bg-cyan-500/15 text-cyan-200'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && (
                    <span className="rounded bg-teal-500/20 px-1.5 py-0.5 font-mono text-[10px] text-teal-300">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
