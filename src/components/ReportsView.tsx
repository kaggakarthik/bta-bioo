import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  AppSettings,
  FabricationBatch,
  Material,
  ProductionCost,
  QualityTest,
  Seedling,
} from '../types';

interface ReportsViewProps {
  settings: AppSettings;
  materials: Material[];
  batches: FabricationBatch[];
  seedlings: Seedling[];
  tests: QualityTest[];
  costs: ProductionCost[];
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<unknown>>) {
  const bom = '\uFEFF';
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ];
  const blob = new Blob([bom + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ReportsView({
  settings,
  materials,
  batches,
  seedlings,
  tests,
  costs,
  onNotify,
}: ReportsViewProps) {
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('all');
  const currency = settings.currencySymbol || '₹';

  const visibleBatches =
    selectedBatchFilter === 'all'
      ? batches
      : batches.filter((b) => String(b.id) === selectedBatchFilter);

  const visibleTests =
    selectedBatchFilter === 'all'
      ? tests
      : tests.filter((t) => String(t.batchId) === selectedBatchFilter);

  const visibleCosts =
    selectedBatchFilter === 'all'
      ? costs
      : costs.filter((c) => String(c.batchId) === selectedBatchFilter);

  const exportMaterials = () => {
    downloadCsv(
      'biopot_raw_materials.csv',
      ['Material', 'Category', 'Available Qty', 'Unit', 'Consumed Qty', 'Unit Cost', 'Stock Value', 'Supplier'],
      materials.map((m) => [
        m.name,
        m.category,
        m.quantity,
        m.unit,
        m.consumedQuantity,
        m.unitCost,
        m.stockValue,
        m.supplier,
      ]),
    );
    onNotify('Exported raw materials CSV.');
  };

  const exportBatches = () => {
    downloadCsv(
      'biopot_fabrication_batches.csv',
      [
        'Batch Code',
        'Pot Name',
        'Shape',
        'Height (mm)',
        'Top Dia (mm)',
        'Bottom Dia (mm)',
        'Wall (mm)',
        'Quantity Produced',
        'Date',
        'Drying Method',
        'Drying Hours',
        'Workflow Progress',
        'Status',
      ],
      visibleBatches.map((b) => [
        b.batchCode,
        b.potName,
        b.potShape,
        b.heightMm,
        b.topDiameterMm,
        b.bottomDiameterMm,
        b.wallThicknessMm,
        b.quantityProduced,
        b.fabricationDate,
        b.dryingMethod,
        b.dryingHours,
        `${b.completedStepsCount}/7`,
        b.status,
      ]),
    );
    onNotify('Exported fabrication batches CSV.');
  };

  const exportTests = () => {
    downloadCsv(
      'biopot_quality_tests.csv',
      [
        'Batch Code',
        'Pot Name',
        'Test Date',
        'Weight (g)',
        'Water Absorption (%)',
        'Pot Strength (N)',
        'Degradation (Days)',
        'Soil Moisture (%)',
        'Germination Rate (%)',
        'Growth Rate (mm/day)',
        'Grade',
      ],
      visibleTests.map((t) => [
        t.batchCode,
        t.potName,
        t.testDate,
        t.potWeightG,
        t.waterAbsorptionPct,
        t.potStrengthN,
        t.degradationDays,
        t.soilMoisturePct,
        t.germinationRatePct,
        t.seedlingGrowthRateMmDay,
        t.overallGrade,
      ]),
    );
    onNotify('Exported quality testing CSV.');
  };

  const exportCosts = () => {
    downloadCsv(
      'biopot_cost_analysis.csv',
      [
        'Batch Code',
        'Pot Name',
        'Quantity',
        'Raw Material Cost',
        'Labour Cost',
        'Energy Overhead',
        'Mould Maintenance',
        'Total Production Cost',
        'Cost Per Pot',
        'Date',
      ],
      visibleCosts.map((c) => [
        c.batchCode,
        c.potName,
        c.quantityProduced,
        c.rawMaterialCost,
        c.labourCost,
        c.energyOverheadCost,
        c.mouldingMaintenanceCost,
        c.totalProductionCost,
        c.costPerPot,
        c.costDate,
      ]),
    );
    onNotify('Exported production cost analysis CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Export & Print Controls */}
      <div className="no-print bg-white border border-[#DFE7E1] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0F1E17]">
              Engineering Reports & Data Export
            </h2>
            <p className="text-sm text-[#4A5D52]">
              Print formatted project evaluation sheets or export structured CSV datasets for Excel analysis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedBatchFilter}
              onChange={(e) => setSelectedBatchFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
            >
              <option value="all">All Fabrication Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchCode} — {b.potName}
                </option>
              ))}
            </select>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#EEF2EE]">
          <button
            onClick={exportMaterials}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F1F5F2] hover:bg-[#E4ECE6] text-[#112219] text-xs font-medium rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#14532D]" />
            <span>Export Materials CSV</span>
          </button>
          <button
            onClick={exportBatches}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F1F5F2] hover:bg-[#E4ECE6] text-[#112219] text-xs font-medium rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#14532D]" />
            <span>Export Fabrication Batches CSV</span>
          </button>
          <button
            onClick={exportTests}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F1F5F2] hover:bg-[#E4ECE6] text-[#112219] text-xs font-medium rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#14532D]" />
            <span>Export Quality Tests CSV</span>
          </button>
          <button
            onClick={exportCosts}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F1F5F2] hover:bg-[#E4ECE6] text-[#112219] text-xs font-medium rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#14532D]" />
            <span>Export Cost Analysis CSV</span>
          </button>
        </div>
      </div>

      {/* Printable Engineering Report Sheet */}
      <div className="bg-white border border-[#DFE7E1] rounded-xl p-8 space-y-8">
        <div className="border-b border-[#DFE7E1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#53685B]">
              {settings.institution} · {settings.department}
            </p>
            <h3 className="text-2xl font-bold text-[#0F1E17] mt-1">{settings.projectTitle}</h3>
            <p className="text-sm text-[#4A5D52] mt-1">
              Lead Team: {settings.leadResearcher}
            </p>
          </div>
          <div className="text-left sm:text-right font-mono text-xs text-[#5A6D62]">
            <div>Report Date: {new Date().toISOString().slice(0, 10)}</div>
            <div>Batches Included: {visibleBatches.length}</div>
          </div>
        </div>

        {/* Section 1: Fabrication Summary */}
        <section className="print-break-inside-avoid space-y-3">
          <h4 className="text-base font-bold text-[#0F1E17]">
            1. Fabrication Batches & Dimensional Specifications
          </h4>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DFE7E1] text-xs font-medium text-[#53685B]">
                <th className="py-2 pr-3">Batch</th>
                <th className="py-2 pr-3">Pot Design</th>
                <th className="py-2 pr-3">Dimensions (mm)</th>
                <th className="py-2 pr-3 text-right">Produced</th>
                <th className="py-2 pr-3">Drying</th>
                <th className="py-2 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE]">
              {visibleBatches.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-[#14532D]">
                    {b.batchCode}
                  </td>
                  <td className="py-2.5 pr-3 font-medium">{b.potName}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs tabular-nums">
                    {b.heightMm}H × {b.topDiameterMm}/{b.bottomDiameterMm}Ø × {b.wallThicknessMm}t
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {b.quantityProduced}
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-[#4A5D52]">
                    {b.dryingMethod} ({b.dryingHours}h)
                  </td>
                  <td className="py-2.5 text-right font-mono text-xs tabular-nums">
                    {b.fabricationDate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Section 2: Quality Test Comparison */}
        <section className="print-break-inside-avoid space-y-3">
          <h4 className="text-base font-bold text-[#0F1E17]">
            2. Mechanical & Agronomic Quality Evaluation
          </h4>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DFE7E1] text-xs font-medium text-[#53685B]">
                <th className="py-2 pr-3">Batch</th>
                <th className="py-2 pr-3 text-right">Weight</th>
                <th className="py-2 pr-3 text-right">Water Abs.</th>
                <th className="py-2 pr-3 text-right">Strength</th>
                <th className="py-2 pr-3 text-right">Degradation</th>
                <th className="py-2 pr-3 text-right">Germination</th>
                <th className="py-2 text-right">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE]">
              {visibleTests.map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-[#14532D]">
                    {t.batchCode}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {t.potWeightG} g
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {t.waterAbsorptionPct}%
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {t.potStrengthN} N
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {t.degradationDays} days
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                    {t.germinationRatePct}%
                  </td>
                  <td className="py-2.5 text-right font-mono text-xs font-semibold">
                    {t.overallGrade}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Section 3: Cost Summary & Seedlings */}
        <section className="print-break-inside-avoid grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <h4 className="text-base font-bold text-[#0F1E17]">3. Unit Cost Economics</h4>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DFE7E1] text-xs font-medium text-[#53685B]">
                  <th className="py-2 pr-2">Batch</th>
                  <th className="py-2 pr-2 text-right">Total Cost</th>
                  <th className="py-2 text-right">Cost / Pot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EE]">
                {visibleCosts.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 pr-2 font-mono text-xs">{c.batchCode}</td>
                    <td className="py-2 pr-2 text-right font-mono tabular-nums">
                      {currency}{c.totalProductionCost.toFixed(2)}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-semibold text-[#14532D]">
                      {currency}{c.costPerPot.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3">
            <h4 className="text-base font-bold text-[#0F1E17]">4. Monitored Seedling Trials</h4>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DFE7E1] text-xs font-medium text-[#53685B]">
                  <th className="py-2 pr-2">Seedling</th>
                  <th className="py-2 pr-2">Pot Blend</th>
                  <th className="py-2 text-right">Height</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EE]">
                {seedlings.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-2 font-medium">{s.seedlingName}</td>
                    <td className="py-2 pr-2 text-xs text-[#4A5D52]">{s.potMaterialLabel}</td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      {s.latestHeightCm} cm
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
