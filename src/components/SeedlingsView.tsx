import React, { useMemo, useState } from 'react';
import { Droplets, Plus, Search, Sprout, Trash2, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { FabricationBatch, Seedling } from '../types';
import { ChartCanvas } from './ChartCanvas';

interface SeedlingsViewProps {
  seedlings: Seedling[];
  batches: FabricationBatch[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SeedlingsView({
  seedlings,
  batches,
  onRefresh,
  onNotify,
}: SeedlingsViewProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(seedlings[0]?.id ?? null);
  const [showAddSeedling, setShowAddSeedling] = useState(false);
  const [showAddGrowth, setShowAddGrowth] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [seedlingForm, setSeedlingForm] = useState({
    seedlingCode: `SDL-${101 + seedlings.length}`,
    seedlingName: '',
    plantType: 'Tomato (Solanum lycopersicum)',
    batchId: batches[0]?.id ? String(batches[0].id) : '',
    potMaterialLabel: batches[0] ? `${batches[0].potName} (${batches[0].batchCode})` : 'Coir + Paper',
    plantingDate: new Date().toISOString().slice(0, 10),
    wateringFrequency: '45 mL twice daily',
    sunlightExposure: '6 hrs greenhouse sun',
    status: 'germinating',
    notes: '',
  });

  const [growthForm, setGrowthForm] = useState({
    recordDate: new Date().toISOString().slice(0, 10),
    heightCm: '',
    leafCount: '',
    wateringAmountMl: '45',
    growthStage: 'Vegetative',
    healthCondition: 'Healthy',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return seedlings.filter(
      (s) =>
        !q ||
        s.seedlingName.toLowerCase().includes(q) ||
        s.plantType.toLowerCase().includes(q) ||
        s.potMaterialLabel.toLowerCase().includes(q),
    );
  }, [seedlings, search]);

  const activeSeedling = useMemo(
    () => seedlings.find((s) => s.id === selectedId) || filtered[0] || null,
    [seedlings, selectedId, filtered],
  );

  const comparisonChartConfig = useMemo(() => {
    const palette = ['#14532D', '#A16207', '#15803D', '#0F766E', '#65A30D'];
    const daySet = new Set<number>();
    seedlings.forEach((s) =>
      s.growthRecords.forEach((r) => daySet.add(r.daysAfterPlanting)),
    );
    const days = Array.from(daySet).sort((a, b) => a - b);

    return {
      type: 'line' as const,
      data: {
        labels: days.map((d) => `Day ${d}`),
        datasets: seedlings.map((s, idx) => {
          const byDay = new Map(s.growthRecords.map((r) => [r.daysAfterPlanting, r.heightCm]));
          return {
            label: `${s.seedlingName} — ${s.potMaterialLabel.split('(')[0].trim()}`,
            data: days.map((d) => byDay.get(d) ?? null),
            borderColor: palette[idx % palette.length],
            backgroundColor: palette[idx % palette.length],
            tension: 0.25,
            spanGaps: true,
            pointRadius: 4,
          };
        }),
      },
      options: {
        plugins: {
          legend: { position: 'bottom' as const, labels: { boxWidth: 12 } },
        },
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Seedling Height (cm)' },
            grid: { color: '#EEF2EE' },
          },
          x: { grid: { display: false } },
        },
      },
    };
  }, [seedlings]);

  const handleCreateSeedling = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const selectedBatch = batches.find((b) => String(b.id) === seedlingForm.batchId);
      const created = await apiFetch<{ id: number; seedlingName: string }>('/api/seedlings', {
        method: 'POST',
        body: JSON.stringify({
          ...seedlingForm,
          batchId: seedlingForm.batchId ? Number(seedlingForm.batchId) : null,
          potMaterialLabel: selectedBatch
            ? `${selectedBatch.potName} (${selectedBatch.batchCode})`
            : seedlingForm.potMaterialLabel,
        }),
      });
      setShowAddSeedling(false);
      setSelectedId(created.id);
      onNotify(`Added seedling "${created.seedlingName}" for monitoring.`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to register seedling.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddGrowth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSeedling) return;
    setSubmitting(true);
    try {
      await apiFetch('/api/growth-records', {
        method: 'POST',
        body: JSON.stringify({
          seedlingId: activeSeedling.id,
          recordDate: growthForm.recordDate,
          heightCm: Number(growthForm.heightCm),
          leafCount: Number(growthForm.leafCount),
          wateringAmountMl: Number(growthForm.wateringAmountMl),
          growthStage: growthForm.growthStage,
          healthCondition: growthForm.healthCondition,
          notes: growthForm.notes,
        }),
      });
      setShowAddGrowth(false);
      setGrowthForm({
        recordDate: new Date().toISOString().slice(0, 10),
        heightCm: '',
        leafCount: '',
        wateringAmountMl: '45',
        growthStage: 'Vegetative',
        healthCondition: 'Healthy',
        notes: '',
      });
      onNotify(`Logged growth measurement for ${activeSeedling.seedlingName}.`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to log growth record.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSeedling = async (id: number) => {
    try {
      await apiFetch(`/api/seedlings/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      if (selectedId === id) setSelectedId(null);
      onNotify('Seedling record removed.');
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to delete seedling.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DFE7E1] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F1E17]">Seedling & Growth Monitoring</h2>
          <p className="text-sm text-[#4A5D52]">
            Compare plant height, leaf expansion, and irrigation performance across biodegradable pot formulations.
          </p>
        </div>
        <button
          onClick={() => {
            setSeedlingForm((prev) => ({
              ...prev,
              seedlingCode: `SDL-${101 + seedlings.length}`,
            }));
            setShowAddSeedling((v) => !v);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Plant New Seedling</span>
        </button>
      </div>

      {/* Add Seedling Form */}
      {showAddSeedling && (
        <form
          onSubmit={handleCreateSeedling}
          className="bg-white border border-[#14532D]/30 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#EEF2EE] pb-3">
            <h3 className="text-base font-semibold text-[#0F1E17]">
              Register Planted Seedling
            </h3>
            <button
              type="button"
              onClick={() => setShowAddSeedling(false)}
              className="p-1 text-[#5A6D62] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Code *</label>
              <input
                type="text"
                required
                value={seedlingForm.seedlingCode}
                onChange={(e) => setSeedlingForm({ ...seedlingForm, seedlingCode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Seedling Name *
              </label>
              <input
                type="text"
                required
                value={seedlingForm.seedlingName}
                onChange={(e) => setSeedlingForm({ ...seedlingForm, seedlingName: e.target.value })}
                placeholder="e.g., Okra Trial-F"
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Plant Type *</label>
              <input
                type="text"
                required
                value={seedlingForm.plantType}
                onChange={(e) => setSeedlingForm({ ...seedlingForm, plantType: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Pot Fabrication Batch
              </label>
              <select
                value={seedlingForm.batchId}
                onChange={(e) => setSeedlingForm({ ...seedlingForm, batchId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode} — {b.potName}
                  </option>
                ))}
                <option value="">Custom Pot</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Planting Date *
              </label>
              <input
                type="date"
                required
                value={seedlingForm.plantingDate}
                onChange={(e) => setSeedlingForm({ ...seedlingForm, plantingDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Watering Schedule
              </label>
              <input
                type="text"
                value={seedlingForm.wateringFrequency}
                onChange={(e) =>
                  setSeedlingForm({ ...seedlingForm, wateringFrequency: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Sunlight Exposure
              </label>
              <input
                type="text"
                value={seedlingForm.sunlightExposure}
                onChange={(e) =>
                  setSeedlingForm({ ...seedlingForm, sunlightExposure: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Stage</label>
              <select
                value={seedlingForm.status}
                onChange={(e) => setSeedlingForm({ ...seedlingForm, status: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
              >
                <option value="germinating">Germinating</option>
                <option value="vegetative">Vegetative</option>
                <option value="transplanted">Transplanted</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddSeedling(false)}
              className="px-4 py-2 text-sm text-[#4A5D52] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#14532D] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Seedling'}
            </button>
          </div>
        </form>
      )}

      {/* Comparative Growth Chart */}
      <div className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-3">
        <div>
          <h3 className="text-base font-semibold text-[#0F1E17]">
            Pot Material Growth Comparison
          </h3>
          <p className="text-xs text-[#5A6D62]">
            Comparative seedling height trajectory (cm) across coir, banana fibre, jute-coir, and pure paper pots
          </p>
        </div>
        <ChartCanvas
          config={comparisonChartConfig}
          height={250}
          ariaLabel="Seedling growth comparison line chart"
        />
      </div>

      {/* Split List + Growth Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#DFE7E1] rounded-xl p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5A6D62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search seedlings or pot material..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
            />
          </div>

          <div className="divide-y divide-[#EEF2EE]">
            {filtered.map((s) => {
              const isSelected = activeSeedling?.id === s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`py-3.5 px-3 -mx-3 rounded-lg cursor-pointer ${
                    isSelected ? 'bg-[#F1F5F2]' : 'hover:bg-[#FAFBF9]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#14532D]">
                      {s.seedlingCode}
                    </span>
                    <span className="font-mono text-xs text-[#5A6D62] tabular-nums">
                      Planted {s.plantingDate}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-[#0F1E17]">{s.seedlingName}</span>
                    <span className="font-mono text-xs text-[#0F1E17] tabular-nums">
                      {s.latestHeightCm} cm · {s.latestLeafCount} leaves
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#5A6D62] truncate">
                    {s.plantType} · {s.potMaterialLabel}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-5">
          {activeSeedling ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EEF2EE] pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#14532D]">
                    {activeSeedling.seedlingCode} · {activeSeedling.potMaterialLabel}
                  </p>
                  <h3 className="text-lg font-bold text-[#0F1E17] mt-0.5">
                    {activeSeedling.seedlingName}
                  </h3>
                  <p className="text-xs text-[#5A6D62] mt-1">
                    {activeSeedling.plantType} · {activeSeedling.wateringFrequency} ·{' '}
                    {activeSeedling.sunlightExposure}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowAddGrowth((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    <Sprout className="w-3.5 h-3.5" />
                    <span>Log Growth</span>
                  </button>
                  {confirmDeleteId === activeSeedling.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => handleDeleteSeedling(activeSeedling.id)}
                        className="px-2.5 py-1.5 text-xs bg-red-600 text-white rounded cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1.5 text-xs text-[#4A5D52] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(activeSeedling.id)}
                      className="p-2 text-[#5A6D62] hover:text-red-700 border border-[#DFE7E1] rounded-lg cursor-pointer"
                      title="Delete seedling"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {showAddGrowth && (
                <form
                  onSubmit={handleAddGrowth}
                  className="border border-[#DFE7E1] bg-[#FAFBF9] rounded-xl p-4 space-y-3"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={growthForm.recordDate}
                        onChange={(e) => setGrowthForm({ ...growthForm, recordDate: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DFE7E1] rounded bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                        Height (cm) *
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={growthForm.heightCm}
                        onChange={(e) => setGrowthForm({ ...growthForm, heightCm: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DFE7E1] rounded bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                        Leaves *
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={growthForm.leafCount}
                        onChange={(e) => setGrowthForm({ ...growthForm, leafCount: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DFE7E1] rounded bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                        Watering (mL)
                      </label>
                      <input
                        type="number"
                        value={growthForm.wateringAmountMl}
                        onChange={(e) =>
                          setGrowthForm({ ...growthForm, wateringAmountMl: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DFE7E1] rounded bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4A5D52] mb-1">Stage</label>
                      <select
                        value={growthForm.growthStage}
                        onChange={(e) =>
                          setGrowthForm({ ...growthForm, growthStage: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DFE7E1] rounded bg-white"
                      >
                        <option value="Germination">Germination</option>
                        <option value="Early Vegetative">Early Vegetative</option>
                        <option value="Vegetative">Vegetative</option>
                        <option value="Transplanted">Transplanted</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#4A5D52] mb-1">Notes</label>
                      <input
                        type="text"
                        value={growthForm.notes}
                        onChange={(e) => setGrowthForm({ ...growthForm, notes: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DFE7E1] rounded bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddGrowth(false)}
                      className="px-3 py-1.5 text-xs text-[#4A5D52] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-1.5 bg-[#14532D] text-white text-xs font-medium rounded cursor-pointer"
                    >
                      Save Log
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFE7E1] text-xs font-medium text-[#53685B]">
                      <th className="py-2.5 pr-3">Day</th>
                      <th className="py-2.5 pr-3">Date</th>
                      <th className="py-2.5 pr-3 text-right">Height</th>
                      <th className="py-2.5 pr-3 text-right">Leaves</th>
                      <th className="py-2.5 pr-3 text-right">Water</th>
                      <th className="py-2.5">Stage & Observation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2EE] text-sm">
                    {activeSeedling.growthRecords.map((rec) => (
                      <tr key={rec.id}>
                        <td className="py-2.5 pr-3 font-mono text-xs text-[#14532D] tabular-nums">
                          D+{rec.daysAfterPlanting}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-xs text-[#5A6D62] tabular-nums">
                          {rec.recordDate}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-medium">
                          {rec.heightCm} cm
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                          {rec.leafCount}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono text-xs tabular-nums text-[#4A5D52]">
                          <span className="inline-flex items-center gap-1">
                            <Droplets className="w-3 h-3 text-[#14532D]" />
                            {rec.wateringAmountMl} mL
                          </span>
                        </td>
                        <td className="py-2.5 text-xs text-[#4A5D52]">
                          <span className="font-medium text-[#0F1E17]">{rec.growthStage}</span>
                          {rec.notes ? ` — ${rec.notes}` : ''}
                        </td>
                      </tr>
                    ))}
                    {activeSeedling.growthRecords.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-sm text-[#5A6D62]">
                          No growth observations logged yet. Click &ldquo;Log Growth&rdquo; above.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-[#5A6D62]">
              Select a seedling to inspect its growth timeline.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
