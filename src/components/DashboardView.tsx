import { useMemo, useState } from 'react';
import { ArrowUpRight, Layers, Leaf, Package, Sprout, TrendingUp } from 'lucide-react';
import { ChartCanvas } from './ChartCanvas';
import { DashboardSummary, PageId } from '../types';

interface DashboardViewProps {
  data: DashboardSummary;
  onNavigate: (page: PageId) => void;
}

export function DashboardView({ data, onNavigate }: DashboardViewProps) {
  const { kpis, settings, latestBatches, materialConsumption, qualityComparison, seedlingGrowthOverview } = data;
  const currency = settings?.currencySymbol || '₹';
  const [heroError, setHeroError] = useState(false);

  const materialChartConfig = useMemo(() => {
    const solidMats = materialConsumption.filter((m) => m.unit === 'kg');
    return {
      type: 'bar' as const,
      data: {
        labels: solidMats.map((m) => m.name.replace(' Natural ', ' ').replace('Shredded ', '')),
        datasets: [
          {
            label: 'Consumed in Batches (kg)',
            data: solidMats.map((m) => m.consumed),
            backgroundColor: '#166534',
            borderRadius: 4,
          },
          {
            label: 'Available Stock (kg)',
            data: solidMats.map((m) => m.available),
            backgroundColor: '#A7C4B0',
            borderRadius: 4,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom' as const, labels: { boxWidth: 12, font: { family: 'DM Sans' } } },
        },
        scales: {
          y: { beginAtZero: true, grid: { color: '#EEF2EE' } },
          x: { grid: { display: false } },
        },
      },
    };
  }, [materialConsumption]);

  const qualityChartConfig = useMemo(() => {
    return {
      type: 'bar' as const,
      data: {
        labels: qualityComparison.map((q) => q.batchCode || `Batch ${q.batchId}`),
        datasets: [
          {
            label: 'Pot Strength (N)',
            data: qualityComparison.map((q) => q.potStrengthN),
            backgroundColor: '#14532D',
            borderRadius: 4,
          },
          {
            label: 'Water Absorption (%)',
            data: qualityComparison.map((q) => q.waterAbsorptionPct),
            backgroundColor: '#A16207',
            borderRadius: 4,
          },
          {
            label: 'Germination Rate (%)',
            data: qualityComparison.map((q) => q.germinationRatePct),
            backgroundColor: '#4D7C0F',
            borderRadius: 4,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom' as const, labels: { boxWidth: 12, font: { family: 'DM Sans' } } },
        },
        scales: {
          y: { beginAtZero: true, grid: { color: '#EEF2EE' } },
          x: { grid: { display: false } },
        },
      },
    };
  }, [qualityComparison]);

  const growthChartConfig = useMemo(() => {
    const palette = ['#14532D', '#A16207', '#15803D', '#0F766E', '#65A30D'];
    const allDaysSet = new Set<number>();
    seedlingGrowthOverview.forEach((s) =>
      s.growthRecords.forEach((r) => allDaysSet.add(r.daysAfterPlanting)),
    );
    const sortedDays = Array.from(allDaysSet).sort((a, b) => a - b);

    return {
      type: 'line' as const,
      data: {
        labels: sortedDays.map((d) => `Day ${d}`),
        datasets: seedlingGrowthOverview.map((s, idx) => {
          const mapByDay = new Map(s.growthRecords.map((r) => [r.daysAfterPlanting, r.heightCm]));
          return {
            label: `${s.seedlingName} (${s.batchCode || s.potMaterialLabel.split(' ')[0]})`,
            data: sortedDays.map((d) => mapByDay.get(d) ?? null),
            borderColor: palette[idx % palette.length],
            backgroundColor: palette[idx % palette.length],
            tension: 0.28,
            spanGaps: true,
            pointRadius: 4,
          };
        }),
      },
      options: {
        plugins: {
          legend: { position: 'bottom' as const, labels: { boxWidth: 12, font: { family: 'DM Sans' } } },
        },
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Height (cm)' },
            grid: { color: '#EEF2EE' },
          },
          x: { grid: { display: false } },
        },
      },
    };
  }, [seedlingGrowthOverview]);

  return (
    <div className="space-y-8">
      {/* Project Header Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#DFE7E1] rounded-xl p-6 lg:p-8 flex flex-col justify-between">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#53685B]">
              {settings.institution} · {settings.department}
            </p>
            <h2 className="text-2xl lg:text-[26px] font-bold tracking-tight text-[#0F1E17]">
              {settings.projectTitle}
            </h2>
            <p className="text-sm text-[#4A5D52] max-w-2xl leading-relaxed">
              Live laboratory telemetry across raw natural fibre inventories, pulp-moulded pot fabrication batches, greenhouse seedling trials, compressive strength evaluations, and per-pot cost economics.
            </p>
          </div>
          <div className="pt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('fabrication')}
              className="px-4 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Fabrication Batch
            </button>
            <button
              onClick={() => onNavigate('reports')}
              className="px-4 py-2 bg-[#F1F5F2] hover:bg-[#E4ECE6] text-[#112219] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Generate Project Report
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl overflow-hidden border border-[#DFE7E1] bg-white min-h-[190px]">
          {!heroError ? (
            <img
              src="/src/assets/images/hero_seedling_pot_1796546880497.jpg"
              alt="Biodegradable seedling pots made from coir and waste paper"
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-[#ECF3EE] flex items-center justify-center p-6 text-center">
              <Leaf className="w-8 h-8 text-[#14532D]" />
            </div>
          )}
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#DFE7E1] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#53685B]">
            <span>Total Pots Fabricated</span>
            <Package className="w-4 h-4 text-[#14532D]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1E17] tabular-nums">
            {kpis.totalPotsFabricated}
          </p>
          <p className="mt-1 text-xs text-[#5A6D62]">Across {kpis.totalBatchesCount} recorded batches</p>
        </div>

        <div className="bg-white border border-[#DFE7E1] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#53685B]">
            <span>Solid Materials Available</span>
            <Layers className="w-4 h-4 text-[#14532D]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1E17] tabular-nums">
            {kpis.totalSolidMaterialsKg} <span className="text-xs font-normal text-[#5A6D62]">kg</span>
          </p>
          <p className="mt-1 text-xs text-[#5A6D62]">
            {kpis.totalRawMaterialsCount} active stocks · {kpis.lowStockCount} low
          </p>
        </div>

        <div className="bg-white border border-[#DFE7E1] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#53685B]">
            <span>Seedlings Monitored</span>
            <Sprout className="w-4 h-4 text-[#14532D]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1E17] tabular-nums">
            {kpis.totalSeedlingsMonitored}
          </p>
          <p className="mt-1 text-xs text-[#5A6D62]">
            Avg germination {kpis.avgGerminationRate}%
          </p>
        </div>

        <div className="bg-white border border-[#DFE7E1] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#53685B]">
            <span>Fabrication Batches</span>
            <TrendingUp className="w-4 h-4 text-[#14532D]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1E17] tabular-nums">
            {kpis.totalBatchesCount}
          </p>
          <p className="mt-1 text-xs text-[#5A6D62]">
            Mean pot strength {kpis.avgStrengthN} N
          </p>
        </div>

        <div className="bg-white border border-[#DFE7E1] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#53685B]">
            <span>Average Pot Cost</span>
            <span className="font-mono text-xs text-[#854D0E]">{currency}</span>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1E17] tabular-nums">
            {currency}{kpis.avgPotCost.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#5A6D62]">Includes fibre, labour & drying</p>
        </div>
      </section>

      {/* Charts Row 1: Material Consumption & Pot Quality Comparison */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F1E17]">
                Material Consumption vs. Stock
              </h3>
              <p className="text-xs text-[#5A6D62]">
                Cumulative kg utilized across batches compared against remaining lab stock
              </p>
            </div>
            <button
              onClick={() => onNavigate('materials')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Inventory</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <ChartCanvas
            config={materialChartConfig}
            height={260}
            ariaLabel="Bar chart showing raw material consumption versus available stock"
          />
        </div>

        <div className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F1E17]">
                Pot Quality Comparison by Batch
              </h3>
              <p className="text-xs text-[#5A6D62]">
                Compressive strength (N), water absorption (%), and seed germination (%)
              </p>
            </div>
            <button
              onClick={() => onNavigate('testing')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Quality Lab</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <ChartCanvas
            config={qualityChartConfig}
            height={260}
            ariaLabel="Bar chart comparing pot strength, water absorption, and germination across batches"
          />
        </div>
      </section>

      {/* Charts Row 2: Seedling Growth Overview & Latest Fabrication Activities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F1E17]">
                Seedling Growth Overview
              </h3>
              <p className="text-xs text-[#5A6D62]">
                Height progression (cm) across biodegradable pot fibre formulations
              </p>
            </div>
            <button
              onClick={() => onNavigate('seedlings')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Monitor</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <ChartCanvas
            config={growthChartConfig}
            height={260}
            ariaLabel="Line chart showing seedling height growth over days after planting"
          />
        </div>

        <div className="lg:col-span-6 bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F1E17]">
                Latest Fabrication Activities
              </h3>
              <p className="text-xs text-[#5A6D62]">
                Recent production batches and 7-step workflow completion progress
              </p>
            </div>
            <button
              onClick={() => onNavigate('fabrication')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>All Batches</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DFE7E1] text-xs font-medium text-[#53685B]">
                  <th className="py-2.5 pr-3">Batch</th>
                  <th className="py-2.5 pr-3">Pot Design</th>
                  <th className="py-2.5 pr-3 text-right">Qty</th>
                  <th className="py-2.5 pr-3">Workflow</th>
                  <th className="py-2.5 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EE] text-sm">
                {latestBatches.map((batch) => {
                  const pct = Math.round((batch.completedStepsCount / 7) * 100);
                  return (
                    <tr key={batch.id} className="hover:bg-[#F7F9F7]">
                      <td className="py-3 pr-3 font-mono text-xs font-medium text-[#14532D] whitespace-nowrap">
                        {batch.batchCode}
                      </td>
                      <td className="py-3 pr-3 text-[#0F1E17]">
                        <div className="font-medium truncate max-w-[170px]">{batch.potName}</div>
                        <div className="text-xs text-[#5A6D62]">
                          {batch.heightMm}×{batch.topDiameterMm} mm
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-[#0F1E17]">
                        {batch.quantityProduced}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 bg-[#E4ECE6] rounded overflow-hidden">
                            <div
                              className="h-full bg-[#166534]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-[#4A5D52] tabular-nums">
                            {batch.completedStepsCount}/7
                          </span>
                        </div>
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-[#5A6D62] tabular-nums whitespace-nowrap">
                        {batch.fabricationDate}
                      </td>
                    </tr>
                  );
                })}
                {latestBatches.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-[#5A6D62]">
                      No fabrication batches recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
