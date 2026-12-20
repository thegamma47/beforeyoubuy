# BeforeYouBuy — Calculation Methodology

All formulas reside in pure, zero-dependency TypeScript modules inside `server/src/modules/calculations/`. Both the Express backend and the React client (via `@engine` Vite alias) execute the exact same code so live previews never drift from persisted reports.

## 1. Total Cost of Ownership (No Double-Counting Invariant)

```
Gross Spend = Purchase Price
            + Financing Interest (accrued within ownership horizon ONLY)
            + Financing Processing Fee
            + Electricity Cost
            + Maintenance (monthly + annual tracked separately)
            + Repairs
            + Accessories (one-time)
            + Consumables
            + Insurance
            + Other Recurring Expenses

Net TCO = Gross Spend - Estimated Resale Value
```

- **Depreciation** (`Purchase Price - Estimated Resale Value`) is displayed for clarity, **never** added on top of `Net TCO`.
- **Loan principal** is already included in `Purchase Price`, so only reducing-balance **interest** and processing fees are added.
- When `adjustForInflation` is enabled, year `t` (0-indexed) recurring costs scale by `(1 + inflationRate)^t`.

## 2. Electricity Cost

```
dailyKwh   = (wattageWatts × dailyUsageHours) / 1000 × quantity
monthlyKwh = dailyKwh × daysPerMonth
monthlyCost = monthlyKwh × tariffPerKwh
annualCost  = monthlyCost × 12
```

Inside the Ownership Simulator, `daysPerYear = min(365, daysPerWeek × 52)` keeps electricity and usage frequency physically aligned.

## 3. Depreciation & Resale Models

- **Straight-line**: `max(salvage, price - ((price - salvage) / lifespan) × age)`
- **Declining-balance**: `max(salvage, price × (1 - rate)^age)`
- **Custom curve**: Linearly interpolates user-defined remaining `%` values from Year 0 (`100%`).
- Standalone resale valuations support condition multipliers (`excellent: 1.05`, `good: 1.0`, `fair: 0.88`, `poor: 0.72`), capped at original purchase price.

## 4. Loan EMI Amortization

For loan principal `P`, monthly rate `r = annualRate / 100 / 12`, and tenure `n` months:
- If `r === 0`: `EMI = P / n`
- Else: `EMI = P × r × (1 + r)^n / ((1 + r)^n - 1)`

## 5. Buy vs Rent Comparison

- **Buying Net Cost** at month `m`: `Down Payment + Upfront Fees + Σ(EMI + Maintenance + Insurance) - Resale(m)`
- **Renting Total Cost** at month `m`: `Σ(Rent_year + Additional Expenses) + Deposit Opportunity Cost`
- Refundable **security deposit** principal is never treated as lost cash; only its opportunity cost (default `6% p.a.` FD benchmark, editable) is included.
- Rent escalates on each 12-month anniversary: `Rent_year = BaseRent × (1 + annualIncrease)^yearIndex`.
- **Break-even month**: first month where `Buying Net Cost ≤ Renting Total Cost`.

## 6. Cost per Use

`costPerUse = max(0, purchasePrice + additionalExpenses - resaleValue) / totalExpectedUses`

If `totalExpectedUses === 0`, the engine returns `null` with an explicit warning rather than `Infinity` or `NaN`.

## 7. Purchase Risk Score (0–100)

Weighted normalized sum across active financial indicators:
- Hidden ownership cost burden (base weight `0.20`)
- Depreciation loss (`0.18`)
- Maintenance & repair load (`0.14`)
- Usage frequency (`0.14`)
- Cost per use efficiency relative to sticker price (`0.12`)
- Electricity impact (`0.08`)
- Financing interest cost (`0.07`)
- Buy vs Rent economics (`0.07`)

Weights automatically re-normalize across active indicators only. Expensive items are **never** penalized solely for high purchase price.
