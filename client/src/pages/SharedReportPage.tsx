import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { simulationsApi } from '@/services/api';
import { Button, Skeleton } from '@/components/ui/primitives';
import { PageHeader, RiskBadge, StatCard } from '@/components/common/Shared';
import { OwnershipTimelinePanel, RegretAnalysisPanel } from '@/components/simulator/OwnershipCharts';
import { CATEGORY_LABELS, formatINR } from '@/utils/format';

export function SharedReportPage() {
  const { shareId } = useParams<{ shareId: string }>();

  const query = useQuery({
    queryKey: ['shared-report', shareId],
    queryFn: () => simulationsApi.getShared(shareId!),
    enabled: Boolean(shareId),
    retry: false,
  });

  if (query.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const sim = query.data;
  if (!sim || query.isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center space-y-4">
        <h1 className="text-xl font-semibold text-ink">Report unavailable</h1>
        <p className="text-sm text-ink-secondary">
          This shareable link is invalid or the owner has revoked public access.
        </p>
        <Button asChild>
          <Link to="/simulator">Run your own simulation</Link>
        </Button>
      </div>
    );
  }

  const res = sim.calculatedResults;
  const b = res.breakdown;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-6">
      <PageHeader
        title={sim.productName}
        description={`Read-only shared report · ${CATEGORY_LABELS[sim.category]}${sim.brand ? ` · ${sim.brand}` : ''} · ${sim.ownershipDurationYears}-year horizon`}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/simulator">Create your own simulation</Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Purchase price" value={formatINR(b.purchasePrice)} />
        <StatCard
          label="Net ownership cost"
          value={formatINR(b.totalOwnershipCost)}
          subtext={`Resale credit: −${formatINR(b.estimatedResaleValue)}`}
          tone="accent"
        />
        <StatCard
          label="Monthly average"
          value={formatINR(res.averageMonthlyCost)}
          subtext={`${formatINR(res.costPerDay)}/day · ${formatINR(res.costPerUse, true)}/use`}
        />
        <div className="ledger-card rounded-xl p-4.5 flex flex-col justify-between">
          <span className="text-xs font-medium text-ink-muted">Purchase risk</span>
          <div className="mt-2">
            <RiskBadge score={sim.regretAnalysis.overallScore} level={sim.regretAnalysis.riskLevel} />
          </div>
        </div>
      </div>

      <OwnershipTimelinePanel result={res} />
      <RegretAnalysisPanel regret={sim.regretAnalysis} />
    </div>
  );
}
