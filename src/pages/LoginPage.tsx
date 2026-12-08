import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Database,
  KeyRound,
  Mail,
  PlugZap,
  Radio,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { Badge, Button, Card, SupabaseStatusBanner } from '@/components';
import { getDefaultRouteForRole, useAuth } from '@/hooks';
import {
  clearLocalSupabaseConfig,
  isEnvConfigured,
  saveLocalSupabaseConfig,
} from '@/services';
import { APP_ROUTES, validateEmail } from '@/utils';

interface LoginLocationState {
  from?: { pathname?: string };
  authNotice?: string;
}

export function LoginPage() {
  const {
    signIn,
    signUp,
    isConfigured,
    isLoading,
    error: authError,
    user,
    isAuthenticated,
    isAdmin,
    isStaff,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LoginLocationState | null) ?? null;

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(locationState?.authNotice ?? null);

  const [projectUrl, setProjectUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [configError, setConfigError] = useState<string | null>(null);

  const handleConnectSupabase = (event: FormEvent) => {
    event.preventDefault();
    setConfigError(null);
    try {
      saveLocalSupabaseConfig(projectUrl, anonKey);
      window.location.reload();
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : 'Invalid Supabase configuration.');
    }
  };

  const handleDisconnectLocal = () => {
    clearLocalSupabaseConfig();
    window.location.reload();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setNotice(null);

    if (!isConfigured) {
      setFormError(
        'Supabase is not connected yet. Connect your Project URL & Anon Key below or add them to .env.local.',
      );
      return;
    }

    if (!validateEmail(email)) {
      setFormError('Please enter a valid institutional email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && fullName.trim().length < 2) {
      setFormError('Please provide your full name.');
      return;
    }

    try {
      if (mode === 'signin') {
        const loggedInUser = await signIn({ email: email.trim(), password });
        const target = locationState?.from?.pathname;
        const destination =
          target && target !== APP_ROUTES.LOGIN
            ? target
            : getDefaultRouteForRole(loggedInUser?.role);
        navigate(destination, {
          replace: true,
        });
      } else {
        const result = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          studentId: studentId.trim() || undefined,
        });
        if (result.requiresEmailConfirmation) {
          setNotice(
            'Account created. Please confirm your email address before signing in.',
          );
        } else {
          navigate(APP_ROUTES.STUDENT_DASHBOARD, { replace: true });
        }
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to complete authentication.');
    }
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 py-4">
      <SupabaseStatusBanner isConfigured={isConfigured} error={authError} contextLabel="Supabase Auth" />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="flex flex-col justify-between gap-6 lg:col-span-2">
          <div>
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </div>
            <Badge tone="cyan" className="mb-3">
              CampusPulse AI Access
            </Badge>
            <h1 className="text-2xl font-bold text-white">
              Unified Campus Issue & Operations Portal
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              Sign in with your Supabase-backed campus account to submit reports, track real-time
              resolutions, or manage departmental SLA queues.
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-4 text-xs text-slate-300">
            <p className="font-semibold text-cyan-300">Security Controls</p>
            <ul className="space-y-1.5 text-slate-400">
              <li>• New signups are provisioned strictly as <code className="font-mono text-slate-200">student</code></li>
              <li>• Staff & admin promotions are enforced server-side in PostgreSQL</li>
              <li>• Row-Level Security scopes every complaint & audit timeline</li>
            </ul>
          </div>
        </Card>

        <Card className="lg:col-span-3">
          {isAuthenticated && user ? (
            <div className="flex flex-col items-start gap-4 py-4">
              <Badge tone="teal" dot>
                Active Session
              </Badge>
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Signed in as {user.full_name}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {user.email} · Role: <span className="font-mono text-cyan-300">{user.role}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to={getDefaultRouteForRole(user.role)}>
                  <Button icon={<ArrowRight className="h-4 w-4" />}>
                    Open {isAdmin || isStaff ? 'Operations Dashboard' : 'Student Dashboard'}
                  </Button>
                </Link>
                <Link to={APP_ROUTES.REPORT_ISSUE}>
                  <Button variant="secondary">Report Issue</Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {mode === 'signin' ? 'Sign in to CampusPulse' : 'Create Student Account'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {mode === 'signin'
                      ? 'Authenticate via Supabase Auth'
                      : 'Self-registration provisions a standard student profile'}
                  </p>
                </div>
                <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setFormError(null);
                    }}
                    className={`rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                      mode === 'signin'
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setFormError(null);
                    }}
                    className={`rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-xs">
                    <span className="font-medium text-slate-300">Full Name</span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1.5 text-xs">
                    <span className="font-medium text-slate-300">Student ID (optional)</span>
                    <input
                      type="text"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="CP-2026-0412"
                      className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                    />
                  </label>
                </div>
              )}

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-300">Institutional Email</span>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/70 pr-3 pl-9 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                  />
                </div>
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-slate-300">Password</span>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    type="password"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-10 w-full rounded-xl border border-slate-800 bg-slate-950/70 pr-3 pl-9 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none"
                  />
                </div>
              </label>

              {(formError || authError) && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                  <span>{formError ?? authError}</span>
                </div>
              )}

              {notice && (
                <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 px-3.5 py-2.5 text-xs text-teal-200">
                  {notice}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500">
                  {!isConfigured
                    ? 'Connect Supabase below or via .env.local to authenticate.'
                    : 'Session persisted securely via Supabase Auth.'}
                </p>
                <div className="flex items-center gap-2">
                  {isConfigured && !isEnvConfigured && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleDisconnectLocal}
                    >
                      Disconnect Local Keys
                    </Button>
                  )}
                  <Button
                    type="submit"
                    isLoading={isLoading}
                    icon={mode === 'signup' ? <UserPlus className="h-4 w-4" /> : undefined}
                  >
                    {mode === 'signin' ? 'Sign In' : 'Create Account'}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </Card>
      </div>

      {!isConfigured && (
        <Card className="space-y-4 border-cyan-500/25">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div className="flex items-center gap-2.5">
              <Database className="h-4.5 w-4.5 text-cyan-300" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Connect Supabase Project on Localhost
                </h2>
                <p className="text-xs text-slate-400">
                  Paste your public Supabase URL and Anon Key (stored in browser localStorage) or add
                  them to <code className="font-mono text-cyan-300">.env.local</code>.
                </p>
              </div>
            </div>
            <Link to={APP_ROUTES.STUDENT_DASHBOARD}>
              <Button variant="outline" size="sm">
                Preview Dashboards Without Auth
              </Button>
            </Link>
          </div>

          <form onSubmit={handleConnectSupabase} className="grid gap-3 sm:grid-cols-5">
            <input
              type="url"
              value={projectUrl}
              onChange={(e) => setProjectUrl(e.target.value)}
              placeholder="https://your-project.supabase.co"
              aria-label="Supabase Project URL"
              className="h-10 rounded-xl border border-slate-800 bg-slate-950/75 px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none sm:col-span-2"
            />
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="Supabase anon public key"
              aria-label="Supabase Anon Key"
              className="h-10 rounded-xl border border-slate-800 bg-slate-950/75 px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none sm:col-span-2"
            />
            <Button
              type="submit"
              size="md"
              icon={<PlugZap className="h-4 w-4" aria-hidden="true" />}
            >
              Connect
            </Button>
          </form>

          {configError && (
            <p role="alert" className="text-xs text-rose-300">
              {configError}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
