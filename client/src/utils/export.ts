import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { OwnershipInput, OwnershipResult, RegretAnalysisResult } from '@engine/types';
import { CATEGORY_LABELS, formatINR } from './format';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadSimulationCsv(
  productName: string,
  input: OwnershipInput,
  result: OwnershipResult,
  regret: RegretAnalysisResult
) {
  const rows: (string | number | null)[][] = [
    ['BeforeYouBuy — Ownership Cost Report'],
    ['Product', productName],
    ['Category', CATEGORY_LABELS[input.category] ?? input.category],
    ['Duration (Years)', result.ownershipDurationYears],
    ['Inflation Adjusted', result.inflationAdjusted ? `Yes (${input.depreciationInfo.annualInflationRate}%)` : 'No'],
    [],
    ['Cost Breakdown Item', 'Amount (INR)'],
    ['Purchase Price', result.breakdown.purchasePrice],
    ['Electricity', result.breakdown.electricity],
    ['Maintenance', result.breakdown.maintenance],
    ['Repairs', result.breakdown.repairs],
    ['Accessories', result.breakdown.accessories],
    ['Consumables', result.breakdown.consumables],
    ['Insurance', result.breakdown.insurance],
    ['Financing Interest', result.breakdown.financingInterest],
    ['Processing Fee', result.breakdown.financingProcessingFee],
    ['Other Recurring', result.breakdown.otherRecurring],
    ['Gross Total Spend', result.breakdown.grossTotalSpend],
    ['Less: Estimated Resale Value', -result.breakdown.estimatedResaleValue],
    ['Net Total Ownership Cost (TCO)', result.breakdown.totalOwnershipCost],
    ['Average Monthly Ownership Cost', result.averageMonthlyCost],
    ['Cost Per Day', result.costPerDay],
    ['Cost Per Use', result.costPerUse ?? 'N/A'],
    ['Purchase Risk Score', `${regret.overallScore}/100 (${regret.riskLevel})`],
    [],
    ['Year', 'Cumulative Gross (INR)', 'Resale Value (INR)', 'Cumulative Net TCO (INR)', 'Monthly Avg (INR)', 'Cost Per Use (INR)'],
    ...result.yearlySeries.map((y) => [
      y.year,
      y.cumulativeGrossCost,
      y.estimatedResaleValue,
      y.cumulativeNetTco,
      y.monthlyAverageCost,
      y.costPerUse ?? 'N/A',
    ]),
    [],
    ['Assumptions'],
    ...result.assumptions.map((a) => [a]),
    [],
    ['Risk Findings'],
    ...regret.findings.map((f) => [f]),
  ];

  const csv = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${productName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-beforeyoubuy.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** jsPDF Helvetica lacks the ₹ glyph, so format INR as "Rs. " for crisp PDF rendering */
function pdfInr(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'N/A';
  return `Rs. ${Math.round(val).toLocaleString('en-IN')}`;
}

export function downloadSimulationPdf(
  productName: string,
  input: OwnershipInput,
  result: OwnershipResult,
  regret: RegretAnalysisResult
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 42;

  // Header strip
  doc.setFillColor(15, 92, 92);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 72, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('BEFOREYOUBUY  |  TOTAL COST OF OWNERSHIP REPORT', margin, 30);
  doc.setFontSize(19);
  doc.text(productName, margin, 54);

  doc.setTextColor(51, 65, 85);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  const meta = `Category: ${CATEGORY_LABELS[input.category] ?? input.category}   |   Horizon: ${result.ownershipDurationYears} years   |   Generated: ${new Date().toLocaleDateString('en-IN')}`;
  doc.text(meta, margin, 94);

  // KPI summary boxes
  const kpis = [
    { label: 'Purchase Price', value: pdfInr(result.breakdown.purchasePrice) },
    { label: 'Net Ownership Cost', value: pdfInr(result.breakdown.totalOwnershipCost) },
    { label: 'Monthly Average', value: pdfInr(result.averageMonthlyCost) },
    { label: 'Risk Score', value: `${regret.overallScore} / 100` },
  ];
  const boxW = (doc.internal.pageSize.getWidth() - margin * 2 - 24) / 4;
  kpis.forEach((k, idx) => {
    const x = margin + idx * (boxW + 8);
    doc.setFillColor(248, 249, 250);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, 108, boxW, 52, 4, 4, 'FD');
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8.5);
    doc.text(k.label, x + 10, 126);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(k.value, x + 10, 147);
    doc.setFont('helvetica', 'normal');
  });

  // Cost breakdown table
  autoTable(doc, {
    startY: 178,
    margin: { left: margin, right: margin },
    head: [['Cost Component', 'Estimated Amount']],
    body: [
      ['Initial Purchase Price', pdfInr(result.breakdown.purchasePrice)],
      ['Electricity Cost', pdfInr(result.breakdown.electricity)],
      ['Maintenance', pdfInr(result.breakdown.maintenance)],
      ['Repairs', pdfInr(result.breakdown.repairs)],
      ['Accessories (upfront)', pdfInr(result.breakdown.accessories)],
      ['Consumables', pdfInr(result.breakdown.consumables)],
      ['Insurance', pdfInr(result.breakdown.insurance)],
      ['Financing Interest', pdfInr(result.breakdown.financingInterest)],
      ['Processing Fee & Other', pdfInr(result.breakdown.financingProcessingFee + result.breakdown.otherRecurring)],
      ['Gross Total Spend', pdfInr(result.breakdown.grossTotalSpend)],
      ['Less: Estimated Resale Value', `- ${pdfInr(result.breakdown.estimatedResaleValue)}`],
      ['Net Total Cost of Ownership (TCO)', pdfInr(result.breakdown.totalOwnershipCost)],
      ['Depreciation Loss (reported separately)', pdfInr(result.breakdown.depreciationLoss)],
      ['Cost Per Day / Cost Per Use', `${pdfInr(result.costPerDay)} / ${pdfInr(result.costPerUse)}`],
    ],
    headStyles: { fillColor: [15, 92, 92], fontSize: 9.5 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: { 1: { halign: 'right' } },
  });

  // 5-year projection table
  const afterBreakdown = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 460;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Projected Ownership Timeline', margin, afterBreakdown + 24);

  autoTable(doc, {
    startY: afterBreakdown + 32,
    margin: { left: margin, right: margin },
    head: [['Year', 'Gross Spend', 'Est. Resale', 'Net TCO', 'Avg / Month', 'Cost / Use']],
    body: result.yearlySeries.slice(0, 5).map((y) => [
      `Year ${y.year}`,
      pdfInr(y.cumulativeGrossCost),
      pdfInr(y.estimatedResaleValue),
      pdfInr(y.cumulativeNetTco),
      pdfInr(y.monthlyAverageCost),
      pdfInr(y.costPerUse),
    ]),
    headStyles: { fillColor: [30, 41, 59], fontSize: 9 },
    bodyStyles: { fontSize: 8.8 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
  });

  // Observations & assumptions
  const afterTimeline = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 610;
  let yCursor = afterTimeline + 24;
  if (yCursor > 700) {
    doc.addPage();
    yCursor = 50;
  }

  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Financial Observations (${regret.overallScore}/100 - ${regret.riskLevel})`, margin, yCursor);
  yCursor += 14;
  doc.setFontSize(8.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);

  for (const finding of regret.findings.slice(0, 5)) {
    const lines = doc.splitTextToSize(`• ${finding.replace(/₹/g, 'Rs. ')}`, doc.internal.pageSize.getWidth() - margin * 2);
    doc.text(lines, margin, yCursor);
    yCursor += lines.length * 12 + 2;
  }

  yCursor += 8;
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Assumptions & Disclaimer', margin, yCursor);
  yCursor += 13;
  doc.setFontSize(8.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  for (const a of result.assumptions.slice(0, 5)) {
    const lines = doc.splitTextToSize(`- ${a.replace(/₹/g, 'Rs. ')}`, doc.internal.pageSize.getWidth() - margin * 2);
    doc.text(lines, margin, yCursor);
    yCursor += lines.length * 11;
  }
  doc.text(
    'Note: Projections are mathematical estimates from user assumptions, not guaranteed market prices or financial advice.',
    margin,
    Math.min(yCursor + 12, doc.internal.pageSize.getHeight() - 28)
  );

  doc.save(`${productName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-beforeyoubuy.pdf`);
}

// Keep unused formatINR import warning away if needed
export { formatINR };
