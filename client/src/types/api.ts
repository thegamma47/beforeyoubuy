import type {
  DepreciationInfoInput,
  OwnershipInput,
  OwnershipResult,
  ProductCategory,
  RegretAnalysisResult,
  RiskLevel,
  RunningExpensesInput,
  UsageInfoInput,
} from '@engine/types';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  profile: {
    city?: string;
    currency: string;
    defaultElectricityTariff: number;
    monthlyIncome?: number;
  };
  preferences: {
    theme: 'light' | 'dark' | 'system';
    inflationRate: number;
    includeInflationByDefault: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export type SimulationStatus = 'draft' | 'saved' | 'considering' | 'purchased' | 'skipped';

export interface SimulationDTO {
  _id: string;
  productName: string;
  category: ProductCategory;
  brand?: string;
  description?: string;
  imageUrl?: string;
  purchasePrice: number;
  plannedPurchaseDate?: string;
  ownershipDurationYears: number;
  usefulLifespanYears: number;
  status: SimulationStatus;
  runningExpenses: RunningExpensesInput;
  depreciationInfo: DepreciationInfoInput;
  usageInfo: UsageInfoInput;
  calculatedResults: OwnershipResult;
  regretAnalysis: RegretAnalysisResult;
  buyVsRentSnapshot?: {
    cheaperOption: 'buy' | 'rent' | 'tie';
    savingsAmount: number;
    durationYears: number;
    monthlyRent: number;
  };
  share?: {
    enabled: boolean;
    shareId?: string;
    createdAt?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ScenarioDTO {
  _id: string;
  simulationId: string;
  scenarioName: string;
  notes?: string;
  kind: 'custom' | 'optimistic' | 'realistic' | 'pessimistic';
  assumptions: OwnershipInput;
  results: OwnershipResult;
  regretAnalysis: RegretAnalysisResult;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseSummaryItemDTO {
  _id: string;
  simulationId?: string;
  productName: string;
  category: ProductCategory;
  brand?: string;
  purchaseDate: string;
  actualPurchasePrice: number;
  estimatedTotalCostSnapshot: number;
  estimatedOperatingCostSnapshot: number;
  ownershipDurationYears: number;
  ownershipStatus: 'active' | 'sold' | 'retired' | 'returned';
  salePrice?: number;
  notes?: string;
  expenseCount: number;
  trackedExpenses: number;
  unexpectedExpenses: number;
  actualTotalSpend: number;
  netActualCost: number;
  differenceFromEstimate: number;
  deviationPercent: number;
}

export interface ExpenseDTO {
  _id: string;
  purchaseId: string;
  name: string;
  category: string;
  amount: number;
  date: string;
  notes?: string;
  receiptUrl?: string;
  isUnexpected: boolean;
}

export interface MaintenanceDTO {
  _id: string;
  purchaseId: string | { _id: string; productName: string; category: string };
  maintenanceType: string;
  amount: number;
  date?: string;
  nextDueDate: string;
  completed: boolean;
  notes?: string;
}

export interface DashboardOverviewDTO {
  metrics: {
    totalSimulations: number;
    totalEstimatedOwnershipCost: number;
    totalActualExpensesTracked: number;
    activeOwnershipTrackers: number;
    savedPurchasesCount: number;
  };
  recentSimulations: {
    _id: string;
    productName: string;
    category: ProductCategory;
    purchasePrice: number;
    estimated3YearCost: number;
    estimatedTotalCost: number;
    monthlyOwnershipCost: number;
    riskScore: number;
    riskLevel: RiskLevel;
    status: SimulationStatus;
    updatedAt: string;
  }[];
  recentPurchases: PurchaseSummaryItemDTO[];
  upcomingMaintenance: MaintenanceDTO[];
  overviewChart: {
    id: string;
    name: string;
    purchasePrice: number;
    estimatedTco: number;
    threeYearTco: number;
    monthlyCost: number;
    riskScore: number;
  }[];
  expensesByCategory: { category: string; amount: number }[];
}
