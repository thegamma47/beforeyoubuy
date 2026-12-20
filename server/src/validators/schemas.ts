import { z } from 'zod';
import { PRODUCT_CATEGORIES } from '../models/Simulation.js';
import { EXPENSE_CATEGORIES } from '../models/Expense.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address').max(160).toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  profile: z
    .object({
      city: z.string().trim().max(80).optional(),
      defaultElectricityTariff: z.coerce.number().min(0).max(100).optional(),
      monthlyIncome: z.coerce.number().min(0).max(100000000).optional(),
    })
    .optional(),
  preferences: z
    .object({
      theme: z.enum(['light', 'dark', 'system']).optional(),
      inflationRate: z.coerce.number().min(0).max(30).optional(),
      includeInflationByDefault: z.boolean().optional(),
    })
    .optional(),
});

export const requestResetSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8).max(128),
});

export const categoryEnum = z.enum(PRODUCT_CATEGORIES as [string, ...string[]]);
export const expenseCategoryEnum = z.enum(EXPENSE_CATEGORIES as [string, ...string[]]);

const recurringSchema = z.object({
  enabled: z.boolean().default(false),
  amount: z.coerce.number().min(0).max(100000000).default(0),
});

export const runningExpensesSchema = z.object({
  electricity: z.object({
    enabled: z.boolean().default(false),
    wattageWatts: z.coerce.number().min(0).max(50000).default(0),
    dailyUsageHours: z.coerce.number().min(0).max(24).default(0),
    pricePerKwh: z.coerce.number().min(0).max(100).default(8),
    daysPerWeek: z.coerce.number().min(0).max(7).optional(),
  }),
  monthlyMaintenance: recurringSchema,
  annualMaintenance: recurringSchema,
  repairs: recurringSchema,
  accessories: recurringSchema,
  consumables: recurringSchema,
  insurance: recurringSchema,
  otherRecurring: recurringSchema,
  financing: z
    .object({
      enabled: z.boolean().default(false),
      downPayment: z.coerce.number().min(0).max(100000000).default(0),
      annualInterestRate: z.coerce.number().min(0).max(60).default(0),
      loanDurationMonths: z.coerce.number().min(0).max(360).default(0),
      processingFee: z.coerce.number().min(0).max(10000000).optional().default(0),
    })
    .optional(),
});

export const depreciationInfoSchema = z.object({
  model: z.enum(['straight_line', 'declining_balance', 'custom']).default('straight_line'),
  annualDepreciationRate: z.coerce.number().min(0).max(100).default(15),
  resalePercent: z.coerce.number().min(0).max(100).default(40),
  customValueCurvePercent: z.array(z.coerce.number().min(0).max(100)).max(20).optional(),
  annualInflationRate: z.coerce.number().min(0).max(30).default(6),
  adjustForInflation: z.boolean().optional().default(false),
});

export const usageInfoSchema = z.object({
  daysPerWeek: z.coerce.number().min(0).max(7).default(5),
  hoursPerDay: z.coerce.number().min(0).max(24).default(4),
  frequencyMode: z
    .enum(['daily', 'weekly', 'monthly', 'annual', 'total_lifetime'])
    .default('daily'),
  expectedUsesPerYear: z.coerce.number().min(0).max(100000).optional(),
  expectedTotalUses: z.coerce.number().min(0).max(1000000).optional(),
});

export const ownershipCalcSchema = z.object({
  productName: z.string().trim().max(140).optional(),
  category: categoryEnum.default('other'),
  purchasePrice: z.coerce.number().min(0).max(500000000),
  ownershipDurationYears: z.coerce.number().min(0.5).max(20).default(3),
  usefulLifespanYears: z.coerce.number().min(0.5).max(30).default(5),
  runningExpenses: runningExpensesSchema,
  depreciationInfo: depreciationInfoSchema,
  usageInfo: usageInfoSchema,
});

export const createSimulationSchema = ownershipCalcSchema.extend({
  productName: z.string().trim().min(1, 'Product name is required').max(140),
  brand: z.string().trim().max(80).optional(),
  description: z.string().trim().max(800).optional(),
  imageUrl: z.string().trim().max(500).optional().or(z.literal('')),
  plannedPurchaseDate: z.string().optional().nullable(),
  status: z.enum(['draft', 'saved', 'considering', 'purchased', 'skipped']).optional().default('saved'),
  buyVsRentSnapshot: z
    .object({
      cheaperOption: z.enum(['buy', 'rent', 'tie']),
      savingsAmount: z.coerce.number().min(0),
      durationYears: z.coerce.number().min(0.5).max(20),
      monthlyRent: z.coerce.number().min(0),
    })
    .optional(),
});

export const updateSimulationSchema = createSimulationSchema.partial();

export const createScenarioSchema = z.object({
  simulationId: z.string().min(1),
  scenarioName: z.string().trim().min(1, 'Scenario name is required').max(120),
  notes: z.string().trim().max(500).optional(),
  kind: z.enum(['custom', 'optimistic', 'realistic', 'pessimistic']).optional().default('custom'),
  assumptions: ownershipCalcSchema,
});

export const updateScenarioSchema = z.object({
  scenarioName: z.string().trim().min(1).max(120).optional(),
  notes: z.string().trim().max(500).optional(),
  assumptions: ownershipCalcSchema.optional(),
});

export const electricityCalcSchema = z.object({
  appliances: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1).max(100),
        wattageWatts: z.coerce.number().min(0).max(50000),
        dailyUsageHours: z.coerce.number().min(0).max(24),
        daysPerMonth: z.coerce.number().min(0).max(31),
        pricePerKwh: z.coerce.number().min(0).max(100),
        quantity: z.coerce.number().int().min(1).max(100).optional().default(1),
      })
    )
    .min(1)
    .max(50),
});

export const depreciationCalcSchema = z.object({
  purchasePrice: z.coerce.number().min(0).max(500000000),
  category: categoryEnum.default('other'),
  currentAgeYears: z.coerce.number().min(0).max(30).default(0),
  annualDepreciationRate: z.coerce.number().min(0).max(100).default(15),
  usefulLifespanYears: z.coerce.number().min(0.5).max(30).default(5),
  salvageValuePercent: z.coerce.number().min(0).max(100).default(10),
  model: z.enum(['straight_line', 'declining_balance', 'custom']).default('declining_balance'),
  condition: z.enum(['excellent', 'good', 'fair', 'poor']).optional().default('good'),
  customValueCurvePercent: z.array(z.coerce.number().min(0).max(100)).max(20).optional(),
  projectionYears: z.coerce.number().min(1).max(20).optional(),
});

export const costPerUseCalcSchema = z.object({
  productName: z.string().trim().max(120).optional(),
  purchasePrice: z.coerce.number().min(0).max(500000000),
  lifetimeYears: z.coerce.number().min(0.1).max(30),
  usageFrequencyMode: z.enum(['daily', 'weekly', 'monthly', 'annual', 'total_lifetime']),
  usageCount: z.coerce.number().min(0).max(1000000),
  additionalExpenses: z.coerce.number().min(0).max(500000000).default(0),
  resaleValue: z.coerce.number().min(0).max(500000000).default(0),
});

export const buyVsRentCalcSchema = z.object({
  durationYears: z.coerce.number().min(1).max(20).default(3),
  buy: z.object({
    purchasePrice: z.coerce.number().min(0).max(500000000),
    downPayment: z.coerce.number().min(0).max(500000000),
    annualInterestRate: z.coerce.number().min(0).max(60).default(0),
    loanDurationMonths: z.coerce.number().min(0).max(360).default(0),
    monthlyMaintenance: z.coerce.number().min(0).max(10000000).default(0),
    annualInsurance: z.coerce.number().min(0).max(10000000).default(0),
    estimatedResaleValue: z.coerce.number().min(0).max(500000000).default(0),
    upfrontFees: z.coerce.number().min(0).max(10000000).optional().default(0),
  }),
  rent: z.object({
    monthlyRent: z.coerce.number().min(0).max(10000000),
    securityDeposit: z.coerce.number().min(0).max(100000000).default(0),
    annualRentIncreasePercent: z.coerce.number().min(0).max(30).default(5),
    maintenanceIncludedInRent: z.boolean().default(true),
    additionalMonthlyExpenses: z.coerce.number().min(0).max(10000000).default(0),
    depositOpportunityRatePercent: z.coerce.number().min(0).max(20).optional().default(6),
  }),
});

export const regretCalcSchema = ownershipCalcSchema.extend({
  monthlyIncome: z.coerce.number().min(0).max(100000000).optional(),
  buyVsRentComparison: z
    .object({
      cheaperOption: z.enum(['buy', 'rent', 'tie']),
      savingsAmount: z.coerce.number().min(0),
      durationYears: z.coerce.number().min(0.5).max(20),
    })
    .optional(),
});

export const createPurchaseSchema = z.object({
  simulationId: z.string().optional(),
  productName: z.string().trim().min(1, 'Product name is required').max(140),
  category: categoryEnum.default('other'),
  brand: z.string().trim().max(80).optional(),
  purchaseDate: z.string().optional(),
  actualPurchasePrice: z.coerce.number().min(0).max(500000000),
  estimatedTotalCostSnapshot: z.coerce.number().min(0).max(500000000).optional(),
  estimatedOperatingCostSnapshot: z.coerce.number().min(0).max(500000000).optional(),
  ownershipDurationYears: z.coerce.number().min(0.5).max(20).optional().default(3),
  ownershipStatus: z.enum(['active', 'sold', 'retired', 'returned']).optional().default('active'),
  salePrice: z.coerce.number().min(0).max(500000000).optional(),
  notes: z.string().trim().max(800).optional(),
});

export const updatePurchaseSchema = createPurchaseSchema.partial();

export const createExpenseSchema = z.object({
  purchaseId: z.string().min(1, 'Purchase is required'),
  name: z.string().trim().min(1, 'Expense name is required').max(140),
  category: expenseCategoryEnum,
  amount: z.coerce.number().min(0).max(500000000),
  date: z.string().optional(),
  notes: z.string().trim().max(500).optional(),
  receiptUrl: z.string().trim().max(500).optional().or(z.literal('')),
  isUnexpected: z.boolean().optional().default(false),
});

export const updateExpenseSchema = createExpenseSchema.omit({ purchaseId: true }).partial();

export const createMaintenanceSchema = z.object({
  purchaseId: z.string().min(1),
  maintenanceType: z.string().trim().min(1).max(120),
  amount: z.coerce.number().min(0).max(100000000).default(0),
  date: z.string().optional(),
  nextDueDate: z.string().min(1, 'Next due date is required'),
  completed: z.boolean().optional().default(false),
  notes: z.string().trim().max(500).optional(),
});

export const updateMaintenanceSchema = createMaintenanceSchema.omit({ purchaseId: true }).partial();
