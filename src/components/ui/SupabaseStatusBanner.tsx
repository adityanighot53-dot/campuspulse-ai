import { Database, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge } from './Badge';

interface SupabaseStatusBannerProps {
  isConfigured: boolean;
  error?: string | null;
  contextLabel?: string;
}

export function SupabaseStatusBanner({
  isConfigured,
  error,
  contextLabel = 'Live Data Pipeline',
}: SupabaseStatusBannerProps) {
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
      >
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>
            <strong className="font-semibold">Supabase query error:</strong> {error}
          </span>
        </div>
        <Badge tone="rose">Attention Required</Badge>
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/25 bg-cyan-500/8 px-4 py-3 text-sm text-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300">
            <Database className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="font-medium text-white">
              Supabase connection pending — zero static fallback data displayed
            </p>
            <p className="text-xs text-slate-400">
              Configure <code className="font-mono text-cyan-300">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-cyan-300">VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code className="font-mono text-cyan-300">.env.local</code> and apply{' '}
              <code className="font-mono text-cyan-300">supabase/schema.sql</code> to stream live{' '}
              {contextLabel.toLowerCase()}.
            </p>
          </div>
        </div>
        <Badge tone="cyan" dot>
          Awaiting Credentials
        </Badge>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-500/25 bg-teal-500/8 px-4 py-2.5 text-xs text-teal-200">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-teal-400" aria-hidden="true" />
        <span>
          Connected to Supabase — streaming live <strong className="text-white">{contextLabel}</strong>
        </span>
      </div>
      <Badge tone="teal" dot>
        Live Sync
      </Badge>
    </div>
  );
}
