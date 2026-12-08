import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { getDefaultRouteForRole, useAuth } from '@/hooks';
import type { UserRole } from '@/types';
import { APP_ROUTES } from '@/utils';
import { Badge, Button, Card } from '../ui';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading, isConfigured } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div
        className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-slate-400"
        aria-busy="true"
        aria-label="Verifying authenticated session"
      >
        <span
          aria-hidden="true"
          className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent"
        />
        <p className="font-mono text-xs tracking-wide text-slate-400">
          Verifying Supabase session...
        </p>
      </div>
    );
  }

  // Before Supabase credentials are configured, allow inspecting the empty UI shell & triage preview
  if (!isConfigured) {
    return <>{children}</>;
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to={APP_ROUTES.LOGIN}
        replace
        state={{
          from: location,
          authNotice: 'Please sign in to access CampusPulse AI.',
        }}
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const homeRoute = getDefaultRouteForRole(user.role);
    return (
      <div className="mx-auto max-w-xl py-12">
        <Card className="space-y-4 border-rose-500/30">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-300">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <Badge tone="rose">403 · Access Restricted</Badge>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Insufficient Role Permissions</h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Your account role (<code className="font-mono text-cyan-300">{user.role}</code>) is
              not authorized to view this route. Required role:{' '}
              <code className="font-mono text-slate-200">{allowedRoles.join(' | ')}</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to={homeRoute}>
              <Button icon={<Lock className="h-4 w-4" aria-hidden="true" />}>
                Return to Permitted Workspace
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
