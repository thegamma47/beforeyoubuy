import React, { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authApi, ApiError } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import { Button, Field, Input, NativeSelect, Switch } from '@/components/ui/primitives';
import { PageHeader } from '@/components/common/Shared';

export function SettingsPage() {
  const { user, setUser, theme, setTheme } = useAppStore();
  const [name, setName] = useState(user?.name ?? '');
  const [city, setCity] = useState(user?.profile?.city ?? '');
  const [tariff, setTariff] = useState(user?.profile?.defaultElectricityTariff ?? 8);
  const [monthlyIncome, setMonthlyIncome] = useState<string>(
    user?.profile?.monthlyIncome ? String(user.profile.monthlyIncome) : ''
  );
  const [inflationRate, setInflationRate] = useState(user?.preferences?.inflationRate ?? 6);
  const [includeInflation, setIncludeInflation] = useState(
    Boolean(user?.preferences?.includeInflationByDefault)
  );

  useEffect(() => {
    if (user) {
      setName(user.name);
      setCity(user.profile?.city ?? '');
      setTariff(user.profile?.defaultElectricityTariff ?? 8);
      setMonthlyIncome(user.profile?.monthlyIncome ? String(user.profile.monthlyIncome) : '');
      setInflationRate(user.preferences?.inflationRate ?? 6);
      setIncludeInflation(Boolean(user.preferences?.includeInflationByDefault));
    }
  }, [user]);

  const mutation = useMutation({
    mutationFn: () =>
      authApi.updateProfile({
        name: name.trim(),
        profile: {
          city: city.trim() || undefined,
          defaultElectricityTariff: tariff,
          monthlyIncome: monthlyIncome ? Number(monthlyIncome) : undefined,
        },
        preferences: {
          theme,
          inflationRate,
          includeInflationByDefault: includeInflation,
        },
      }),
    onSuccess: ({ user: updated }) => {
      setUser(updated);
      toast.success('Preferences saved');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update settings'),
  });

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title="Settings"
        description="Customize your default electricity tariff, inflation assumption, optional affordability benchmark, and theme."
      />

      <div className="ledger-card rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-ink border-b border-line pb-2.5">Profile</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email address">
            <Input value={user?.email ?? ''} disabled />
          </Field>
          <Field label="City (optional)">
            <Input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Bengaluru, Pune, Delhi"
            />
          </Field>
          <Field
            label="Monthly income (optional)"
            prefix="₹"
            hint="Used privately to calculate affordability share in risk analysis."
          >
            <Input
              type="number"
              min={0}
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(e.target.value)}
              placeholder="Optional"
            />
          </Field>
        </div>
      </div>

      <div className="ledger-card rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-ink border-b border-line pb-2.5">
          Calculation defaults
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Default electricity tariff" prefix="₹" suffix="/kWh">
            <Input
              type="number"
              min={0}
              step={0.5}
              value={tariff}
              onChange={(e) => setTariff(Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Default annual inflation" suffix="% p.a.">
            <Input
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={inflationRate}
              onChange={(e) => setInflationRate(Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Appearance">
            <NativeSelect
              value={theme}
              onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
            >
              <option value="light">Light mode</option>
              <option value="dark">Dark mode</option>
            </NativeSelect>
          </Field>
          <div className="flex items-center justify-between rounded-xl border border-line px-3.5 py-2.5 self-end">
            <span className="text-xs font-medium text-ink">Adjust for inflation by default</span>
            <Switch checked={includeInflation} onCheckedChange={setIncludeInflation} />
          </div>
        </div>

        <div className="pt-2">
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </div>
    </div>
  );
}
