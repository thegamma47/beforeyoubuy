import type { ProductCategory, RiskLevel } from '@engine/types';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(value: number | null | undefined, showDecimals = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return showDecimals ? inrDecimalFormatter.format(value) : inrFormatter.format(Math.round(value));
}

export function formatINRCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

export function formatNumber(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatDate(date: string | Date | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatRelativeDate(date: string | Date | undefined): string {
  if (!date) return '—';
  const d = typeof date === 'string' ? new Date(date) : date;
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDate(d);
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  smartphones: 'Smartphones',
  laptops: 'Laptops',
  desktops: 'Desktops',
  tablets: 'Tablets',
  vehicles: 'Cars & SUVs',
  motorcycles: 'Motorcycles',
  home_appliances: 'Home Appliances',
  furniture: 'Furniture',
  electronics: 'Electronics',
  fitness_equipment: 'Fitness Equipment',
  gaming_equipment: 'Gaming Equipment',
  other: 'Other',
};

export const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  maintenance: 'Maintenance',
  repair: 'Repair',
  electricity: 'Electricity',
  accessories: 'Accessories',
  consumables: 'Consumables',
  insurance: 'Insurance',
  other: 'Other',
};

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  saved: 'Saved',
  considering: 'Considering',
  purchased: 'Purchased',
  skipped: 'Skipped',
};

export function riskBadgeClass(level: RiskLevel): string {
  switch (level) {
    case 'low':
      return 'bg-positive-soft text-positive border-positive/25';
    case 'moderate':
      return 'bg-warning-soft text-warning border-warning/25';
    case 'elevated':
      return 'bg-warning-soft text-warning border-warning/40';
    case 'high':
      return 'bg-danger-soft text-danger border-danger/30';
  }
}

export function riskLabel(level: RiskLevel): string {
  switch (level) {
    case 'low':
      return 'Low risk';
    case 'moderate':
      return 'Moderate risk';
    case 'elevated':
      return 'Elevated risk';
    case 'high':
      return 'High risk';
  }
}
