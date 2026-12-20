import type { OwnershipInput, ProductCategory } from '@engine/types';

export interface SimulationTemplate {
  id: string;
  label: string;
  subtitle: string;
  category: ProductCategory;
  input: OwnershipInput;
}

/**
 * Editable Indian consumer example templates.
 * All values are clearly labeled as illustrative defaults that users can modify.
 */
export const SIMULATION_TEMPLATES: SimulationTemplate[] = [
  {
    id: 'laptop',
    label: 'Work Laptop',
    subtitle: '₹70,000 ultrabook · 3 yrs',
    category: 'laptops',
    input: {
      productName: '14" Ultrabook Laptop',
      category: 'laptops',
      purchasePrice: 70000,
      ownershipDurationYears: 3,
      usefulLifespanYears: 5,
      runningExpenses: {
        electricity: { enabled: true, wattageWatts: 55, dailyUsageHours: 7, pricePerKwh: 8, daysPerWeek: 6 },
        monthlyMaintenance: { enabled: false, amount: 0 },
        annualMaintenance: { enabled: true, amount: 1200 },
        repairs: { enabled: true, amount: 2500 },
        accessories: { enabled: true, amount: 4500 },
        consumables: { enabled: false, amount: 0 },
        insurance: { enabled: true, amount: 3000 },
        otherRecurring: { enabled: false, amount: 0 },
        financing: { enabled: false, downPayment: 20000, annualInterestRate: 14, loanDurationMonths: 12, processingFee: 500 },
      },
      depreciationInfo: {
        model: 'straight_line',
        annualDepreciationRate: 20,
        resalePercent: 38,
        annualInflationRate: 6,
        adjustForInflation: false,
      },
      usageInfo: { daysPerWeek: 6, hoursPerDay: 7, frequencyMode: 'daily' },
    },
  },
  {
    id: 'smartphone',
    label: 'Flagship Phone',
    subtitle: '₹79,999 phone · 3 yrs',
    category: 'smartphones',
    input: {
      productName: 'Flagship Smartphone 256GB',
      category: 'smartphones',
      purchasePrice: 79999,
      ownershipDurationYears: 3,
      usefulLifespanYears: 4,
      runningExpenses: {
        electricity: { enabled: true, wattageWatts: 18, dailyUsageHours: 1.5, pricePerKwh: 8, daysPerWeek: 7 },
        monthlyMaintenance: { enabled: false, amount: 0 },
        annualMaintenance: { enabled: false, amount: 0 },
        repairs: { enabled: true, amount: 3000 },
        accessories: { enabled: true, amount: 4500 },
        consumables: { enabled: false, amount: 0 },
        insurance: { enabled: true, amount: 5000 },
        otherRecurring: { enabled: true, amount: 350 }, // mobile plan/cloud
        financing: { enabled: false, downPayment: 25000, annualInterestRate: 15, loanDurationMonths: 12, processingFee: 499 },
      },
      depreciationInfo: {
        model: 'declining_balance',
        annualDepreciationRate: 26,
        resalePercent: 40,
        annualInflationRate: 6,
        adjustForInflation: false,
      },
      usageInfo: { daysPerWeek: 7, hoursPerDay: 4.5, frequencyMode: 'daily' },
    },
  },
  {
    id: 'ac',
    label: '1.5 Ton Inverter AC',
    subtitle: '₹42,000 split AC · 5 yrs',
    category: 'home_appliances',
    input: {
      productName: '1.5 Ton 5-Star Inverter Split AC',
      category: 'home_appliances',
      purchasePrice: 42000,
      ownershipDurationYears: 5,
      usefulLifespanYears: 10,
      runningExpenses: {
        electricity: { enabled: true, wattageWatts: 1100, dailyUsageHours: 6, pricePerKwh: 8.5, daysPerWeek: 5 },
        monthlyMaintenance: { enabled: false, amount: 0 },
        annualMaintenance: { enabled: true, amount: 2200 },
        repairs: { enabled: true, amount: 2000 },
        accessories: { enabled: true, amount: 3500 }, // stabilizer & installation
        consumables: { enabled: false, amount: 0 },
        insurance: { enabled: false, amount: 0 },
        otherRecurring: { enabled: false, amount: 0 },
        financing: { enabled: false, downPayment: 10000, annualInterestRate: 14, loanDurationMonths: 12, processingFee: 300 },
      },
      depreciationInfo: {
        model: 'declining_balance',
        annualDepreciationRate: 16,
        resalePercent: 25,
        annualInflationRate: 6,
        adjustForInflation: false,
      },
      usageInfo: { daysPerWeek: 5, hoursPerDay: 6, frequencyMode: 'daily' },
    },
  },
  {
    id: 'washing_machine',
    label: 'Washing Machine',
    subtitle: '₹34,000 front-load · 5 yrs',
    category: 'home_appliances',
    input: {
      productName: '7 kg Front-Load Washing Machine',
      category: 'home_appliances',
      purchasePrice: 34000,
      ownershipDurationYears: 5,
      usefulLifespanYears: 9,
      runningExpenses: {
        electricity: { enabled: true, wattageWatts: 500, dailyUsageHours: 1.2, pricePerKwh: 8, daysPerWeek: 4 },
        monthlyMaintenance: { enabled: false, amount: 0 },
        annualMaintenance: { enabled: true, amount: 1200 },
        repairs: { enabled: true, amount: 1500 },
        accessories: { enabled: true, amount: 1800 },
        consumables: { enabled: true, amount: 450 }, // detergent & descaler
        insurance: { enabled: false, amount: 0 },
        otherRecurring: { enabled: false, amount: 0 },
        financing: { enabled: false, downPayment: 10000, annualInterestRate: 14, loanDurationMonths: 12, processingFee: 0 },
      },
      depreciationInfo: {
        model: 'straight_line',
        annualDepreciationRate: 15,
        resalePercent: 25,
        annualInflationRate: 6,
        adjustForInflation: false,
      },
      usageInfo: { daysPerWeek: 4, hoursPerDay: 1.2, frequencyMode: 'daily' },
    },
  },
  {
    id: 'refrigerator',
    label: 'Refrigerator',
    subtitle: '₹38,000 double-door · 5 yrs',
    category: 'home_appliances',
    input: {
      productName: '320L Double-Door Refrigerator',
      category: 'home_appliances',
      purchasePrice: 38000,
      ownershipDurationYears: 5,
      usefulLifespanYears: 12,
      runningExpenses: {
        electricity: { enabled: true, wattageWatts: 130, dailyUsageHours: 10, pricePerKwh: 8, daysPerWeek: 7 },
        monthlyMaintenance: { enabled: false, amount: 0 },
        annualMaintenance: { enabled: true, amount: 600 },
        repairs: { enabled: true, amount: 1000 },
        accessories: { enabled: true, amount: 1200 },
        consumables: { enabled: false, amount: 0 },
        insurance: { enabled: false, amount: 0 },
        otherRecurring: { enabled: false, amount: 0 },
        financing: { enabled: false, downPayment: 12000, annualInterestRate: 14, loanDurationMonths: 12, processingFee: 0 },
      },
      depreciationInfo: {
        model: 'straight_line',
        annualDepreciationRate: 12,
        resalePercent: 35,
        annualInflationRate: 6,
        adjustForInflation: false,
      },
      usageInfo: { daysPerWeek: 7, hoursPerDay: 24, frequencyMode: 'daily' },
    },
  },
  {
    id: 'gaming_pc',
    label: 'Gaming PC Rig',
    subtitle: '₹1,15,000 build · 4 yrs',
    category: 'gaming_equipment',
    input: {
      productName: 'Mid-High Gaming Desktop Rig',
      category: 'gaming_equipment',
      purchasePrice: 115000,
      ownershipDurationYears: 4,
      usefulLifespanYears: 6,
      runningExpenses: {
        electricity: { enabled: true, wattageWatts: 380, dailyUsageHours: 4, pricePerKwh: 8.5, daysPerWeek: 6 },
        monthlyMaintenance: { enabled: false, amount: 0 },
        annualMaintenance: { enabled: true, amount: 1500 },
        repairs: { enabled: true, amount: 3500 },
        accessories: { enabled: true, amount: 12000 },
        consumables: { enabled: false, amount: 0 },
        insurance: { enabled: false, amount: 0 },
        otherRecurring: { enabled: true, amount: 450 }, // game subs
        financing: { enabled: false, downPayment: 40000, annualInterestRate: 15, loanDurationMonths: 18, processingFee: 999 },
      },
      depreciationInfo: {
        model: 'declining_balance',
        annualDepreciationRate: 22,
        resalePercent: 35,
        annualInflationRate: 6,
        adjustForInflation: false,
      },
      usageInfo: { daysPerWeek: 6, hoursPerDay: 4, frequencyMode: 'daily' },
    },
  },
  {
    id: 'motorcycle',
    label: '150cc Motorcycle',
    subtitle: '₹1,45,000 bike · 5 yrs',
    category: 'motorcycles',
    input: {
      productName: '150cc Commuter Motorcycle',
      category: 'motorcycles',
      purchasePrice: 145000,
      ownershipDurationYears: 5,
      usefulLifespanYears: 10,
      runningExpenses: {
        electricity: { enabled: false, wattageWatts: 0, dailyUsageHours: 0, pricePerKwh: 8, daysPerWeek: 0 },
        monthlyMaintenance: { enabled: false, amount: 0 },
        annualMaintenance: { enabled: true, amount: 4500 },
        repairs: { enabled: true, amount: 3500 },
        accessories: { enabled: true, amount: 6500 }, // helmet, guard
        consumables: { enabled: true, amount: 2400 }, // petrol estimate
        insurance: { enabled: true, amount: 4200 },
        otherRecurring: { enabled: false, amount: 0 },
        financing: { enabled: true, downPayment: 35000, annualInterestRate: 11.5, loanDurationMonths: 36, processingFee: 1500 },
      },
      depreciationInfo: {
        model: 'declining_balance',
        annualDepreciationRate: 15,
        resalePercent: 45,
        annualInflationRate: 6,
        adjustForInflation: false,
      },
      usageInfo: { daysPerWeek: 6, hoursPerDay: 1.2, frequencyMode: 'daily' },
    },
  },
  {
    id: 'car',
    label: 'Compact SUV Car',
    subtitle: '₹12,00,000 car · 5 yrs',
    category: 'vehicles',
    input: {
      productName: 'Compact SUV (Petrol AT)',
      category: 'vehicles',
      purchasePrice: 1200000,
      ownershipDurationYears: 5,
      usefulLifespanYears: 12,
      runningExpenses: {
        electricity: { enabled: false, wattageWatts: 0, dailyUsageHours: 0, pricePerKwh: 8, daysPerWeek: 0 },
        monthlyMaintenance: { enabled: false, amount: 0 },
        annualMaintenance: { enabled: true, amount: 14000 },
        repairs: { enabled: true, amount: 12000 },
        accessories: { enabled: true, amount: 22000 },
        consumables: { enabled: true, amount: 7500 }, // fuel estimate
        insurance: { enabled: true, amount: 24000 },
        otherRecurring: { enabled: true, amount: 1200 }, // parking/tolls
        financing: { enabled: true, downPayment: 250000, annualInterestRate: 9.2, loanDurationMonths: 60, processingFee: 5000 },
      },
      depreciationInfo: {
        model: 'declining_balance',
        annualDepreciationRate: 13,
        resalePercent: 50,
        annualInflationRate: 6,
        adjustForInflation: false,
      },
      usageInfo: { daysPerWeek: 5, hoursPerDay: 1.5, frequencyMode: 'daily' },
    },
  },
];

export const COST_PER_USE_PRESETS = [
  { name: 'Gym Membership & Gear', price: 18000, years: 1, mode: 'weekly' as const, count: 3, extras: 2500, resale: 0 },
  { name: 'ANC Headphones', price: 24990, years: 3, mode: 'daily' as const, count: 1, extras: 1200, resale: 4000 },
  { name: 'Work Laptop', price: 75000, years: 4, mode: 'daily' as const, count: 1, extras: 8000, resale: 18000 },
  { name: 'Mirrorless Camera', price: 95000, years: 5, mode: 'monthly' as const, count: 3, extras: 15000, resale: 40000 },
  { name: 'Ergonomic Office Chair', price: 22000, years: 6, mode: 'daily' as const, count: 1, extras: 1000, resale: 3000 },
  { name: 'Road Bicycle', price: 32000, years: 4, mode: 'weekly' as const, count: 2, extras: 6000, resale: 10000 },
];
