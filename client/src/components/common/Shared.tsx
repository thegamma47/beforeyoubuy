import React from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun, AlertTriangle } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import { riskBadgeClass, riskLabel } from '@/utils/format';
import type { RiskLevel } from '@engine/types';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group focus-visible:outline-none">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-ink shadow-[var(--shadow-xs)] transition-transform group-hover:scale-[1.03]">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M5 6h6a3.5 3.5 0 0 1 0 7H5V6zm0 7h7a3.5 3.5 0 0 1 0 7H5v-7z" strokeLinejoin="round" />
          <path d="M17.5 6.5l2.5 2.5-2.5 2.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-80" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[15px] font-semibold tracking-tight text-ink">
          Before<span className="text-accent">YouBuy</span>
        </span>
      )}
    </Link>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useAppStore();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

export function RiskBadge({ score, level }: { score: number; level: RiskLevel }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums',
        riskBadgeClass(level)
      )}
    >
      <span className="font-semibold">{score}/100</span>
      <span className="opacity-85">· {riskLabel(level)}</span>
    </span>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  tone = 'default',
  icon,
}: {
  label: string;
  value: string;
  subtext?: string;
  tone?: 'default' | 'accent' | 'positive' | 'warning' | 'danger';
  icon?: React.ReactNode;
}) {
  const valueColor = {
    default: 'text-ink',
    accent: 'text-accent',
    positive: 'text-positive',
    warning: 'text-warning',
    danger: 'text-danger',
  }[tone];

  return (
    <div className="ledger-card rounded-xl p-4.5 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-muted">{label}</span>
        {icon && <span className="text-ink-muted">{icon}</span>}
      </div>
      <div className={cn('text-2xl font-semibold tracking-tight tabular-nums', valueColor)}>
        {value}
      </div>
      {subtext && <p className="text-xs text-ink-secondary">{subtext}</p>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ledger-card rounded-xl px-6 py-12 text-center flex flex-col items-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-subtle text-ink-muted border border-line">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-secondary leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-line mb-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-ink-secondary max-w-2xl leading-relaxed">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="ledger-card-elevated w-full max-w-md rounded-xl p-6">
        <div className="flex items-start gap-3">
          {destructive && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger">
              <AlertTriangle className="h-4.5 w-4.5" />
            </div>
          )}
          <div>
            <h3 className="text-base font-semibold text-ink">{title}</h3>
            <p className="mt-1 text-sm text-ink-secondary leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={destructive ? 'danger' : 'default'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function NoticeBanner({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warning';
  children: React.ReactNode;
}) {
  const styles =
    tone === 'warning'
      ? 'bg-warning-soft border-warning/25 text-warning'
      : 'bg-accent-soft/70 border-accent/20 text-ink-secondary';
  return (
    <div className={cn('rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed', styles)}>
      {children}
    </div>
  );
}
