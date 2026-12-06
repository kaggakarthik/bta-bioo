import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { FabricationBatch, QualityTest } from '../types';
import { ChartCanvas } from './ChartCanvas';

interface TestingViewProps {
  tests: QualityTest[];
  batches: FabricationBatch[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function TestingView({ tests, batches, onRefresh, onNotify }: TestingViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    batchId: batches[0]?.id ? String(batches[0].id) : '',
    testDate: new Date().toISOString().slice(0, 10),
    potWeightG: '26.5',
    waterAbsorptionPct: '150',
    potStrengthN: '160',
    degradationDays: '36',
    soilMoisturePct: '64',
    germinationRatePct: '90',
    seedlingGrowthRateMmDay: '8.2',
    overallGrade: 'Grade A',
    testedBy: 'QA Lab',
    notes: '',
  });

  const radarConfig = useMemo(() => {
    const palette = [
      { border: '#14532D', bg: 'rgba(20, 83, 45, 0.14)' },
      { border: '#A16207', bg: 'rgba(161, 98, 7, 0.14)' },
      { border: '#0F766E', bg: 'rgba(15, 118, 110, 0.14)' },
      { border: '#65A30D', bg: 'rgba(101, 163, 13, 0.14)' },
    ];
    return {
      type: 'radar' as const,
      data: {
        labels: [
          'Strength (norm)',
          'Water Absorption',
          'Soil Moisture',
          'Germination %',
          'Biodegradation Speed',
        ],
        datasets: tests.slice(0, 4).map((t, i) => ({
          label: `${t.batchCode || `Batch ${t.batchId}`} (${t.potName || ''})`,
          data: [
            Math.min(100, Number(((t.potStrengthN / 200) * 100).toFixed(1))),
            Math.min(100, Number(((t.waterAbsorptionPct / 200) * 100).toFixed(1))),
            t.soilMoisturePct,
            t.germinationRatePct,
            Math.min(100, Number(((30 / Math.max(15, t.degradationDays)) * 100).toFixed(1))),
          ],
          borderColor: palette[i % palette.length].border,
          backgroundColor: palette[i % palette.length].bg,
          borderWidth: 2,
          pointRadius: 3,
        })),
      },
      options: {
        plugins: {
          legend: { position: 'bottom' as const, labels: { boxWidth: 12 } },
        },
        scales: {
          r: {
            beginAtZero: true,
            max: 100,
            ticks: { stepSize: 25 },
            grid: { color: '#E4ECE6' },
          },
        },
      },
    };
  }, [tests]);

  const barConfig = useMemo(() => {
    return {
      type: 'bar' as const,
      data: {
        labels: tests.map((t) => t.batchCode || `Batch ${t.batchId}`),
        datasets: [
          {
            label: 'Compressive Strength (N)',
            data: tests.map((t) => t.potStrengthN),
            backgroundColor: '#14532D',
            borderRadius: 4,
          },
          {
            label: 'Degradation Time (Days)',
            data: tests.map((t) => t.degradationDays),
            backgroundColor: '#A16207',
            borderRadius: 4,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom' as const, labels: { boxWidth: 12 } },
        },
        scales: {
          y: { beginAtZero: true, grid: { color: '#EEF2EE' } },
          x: { grid: { display: false } },
        },
      },
    };
  }, [tests]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      batchId: batches[0]?.id ? String(batches[0].id) : '',
      testDate: new Date().toISOString().slice(0, 10),
      potWeightG: '26.5',
      waterAbsorptionPct: '150',
      potStrengthN: '160',
      degradationDays: '36',
      soilMoisturePct: '64',
      germinationRatePct: '90',
      seedlingGrowthRateMmDay: '8.2',
      overallGrade: 'Grade A',
      testedBy: 'QA Lab',
      notes: '',
    });
    setShowForm(true);
  };

  const openEdit = (t: QualityTest) => {
    setEditingId(t.id);
    setForm({
      batchId: String(t.batchId),
      testDate: t.testDate,
      potWeightG: String(t.potWeightG),
      waterAbsorptionPct: String(t.waterAbsorptionPct),
      potStrengthN: String(t.potStrengthN),
      degradationDays: String(t.degradationDays),
      soilMoisturePct: String(t.soilMoisturePct),
      germinationRatePct: String(t.germinationRatePct),
      seedlingGrowthRateMmDay: String(t.seedlingGrowthRateMmDay),
      overallGrade: t.overallGrade,
      testedBy: t.testedBy,
      notes: t.notes,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        batchId: Number(form.batchId),
        testDate: form.testDate,
        potWeightG: Number(form.potWeightG),
        waterAbsorptionPct: Number(form.waterAbsorptionPct),
        potStrengthN: Number(form.potStrengthN),
        degradationDays: Number(form.degradationDays),
        soilMoisturePct: Number(form.soilMoisturePct),
        germinationRatePct: Number(form.germinationRatePct),
        seedlingGrowthRateMmDay: Number(form.seedlingGrowthRateMmDay),
        overallGrade: form.overallGrade,
        testedBy: form.testedBy,
        notes: form.notes,
      };
      if (editingId) {
        await apiFetch(`/api/quality-tests/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onNotify('Quality test results updated.');
      } else {
        await apiFetch('/api/quality-tests', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify('Quality test evaluation recorded.');
      }
      setShowForm(false);
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save quality test.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/quality-tests/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      onNotify('Quality test record deleted.');
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to delete quality test.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#DFE7E1] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#0F1E17]">
              Pot Quality Testing & Mechanical Evaluation
            </h2>
            <p className="mt-1 text-sm text-[#4A5D52]">
              Evaluate dry pot weight, water absorption capacity, axial compressive strength (N), soil biodegradation time, moisture retention, and germination yield across batches.
            </p>
          </div>
          <div className="pt-5">
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Record Quality Test</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl overflow-hidden border border-[#DFE7E1] bg-white">
          <img
            src="/src/assets/images/pot_quality_test_1796546880888.jpg"
            alt="Biodegradable pot undergoing soil moisture and dimensional caliper testing"
            referrerPolicy="no-referrer"
            className="w-full h-44 lg:h-full object-cover"
          />
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#14532D]/30 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#EEF2EE] pb-3">
            <h3 className="text-base font-semibold text-[#0F1E17]">
              {editingId ? 'Edit Quality Test Record' : 'New Batch Quality Test'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-[#5A6D62] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Batch *</label>
              <select
                value={form.batchId}
                disabled={Boolean(editingId)}
                onChange={(e) => setForm({ ...form, batchId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode} — {b.potName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Test Date *</label>
              <input
                type="date"
                required
                value={form.testDate}
                onChange={(e) => setForm({ ...form, testDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Pot Weight (g)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={form.potWeightG}
                onChange={(e) => setForm({ ...form, potWeightG: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Water Absorption (%)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={form.waterAbsorptionPct}
                onChange={(e) => setForm({ ...form, waterAbsorptionPct: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Pot Strength (N)
              </label>
              <input
                type="number"
                step="0.5"
                required
                value={form.potStrengthN}
                onChange={(e) => setForm({ ...form, potStrengthN: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Degradation Time (Days)
              </label>
              <input
                type="number"
                required
                value={form.degradationDays}
                onChange={(e) => setForm({ ...form, degradationDays: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Soil Moisture (%)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={form.soilMoisturePct}
                onChange={(e) => setForm({ ...form, soilMoisturePct: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Seed Germination Rate (%)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={form.germinationRatePct}
                onChange={(e) => setForm({ ...form, germinationRatePct: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Growth Rate (mm/day)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={form.seedlingGrowthRateMmDay}
                onChange={(e) => setForm({ ...form, seedlingGrowthRateMmDay: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Overall Grade</label>
              <select
                value={form.overallGrade}
                onChange={(e) => setForm({ ...form, overallGrade: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
              >
                <option value="Grade A+">Grade A+</option>
                <option value="Grade A">Grade A</option>
                <option value="Grade B">Grade B</option>
                <option value="Grade C">Grade C</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Tested By</label>
              <input
                type="text"
                value={form.testedBy}
                onChange={(e) => setForm({ ...form, testedBy: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Lab Notes</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm text-[#4A5D52] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#14532D] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              {submitting ? 'Saving...' : editingId ? 'Update Test' : 'Save Test Results'}
            </button>
          </div>
        </form>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-[#0F1E17]">
            Multi-Parameter Quality Radar
          </h3>
          <ChartCanvas
            config={radarConfig}
            height={280}
            ariaLabel="Radar chart comparing batch quality test parameters"
          />
        </div>
        <div className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-[#0F1E17]">
            Compressive Strength vs. Biodegradation Window
          </h3>
          <ChartCanvas
            config={barConfig}
            height={280}
            ariaLabel="Bar chart comparing pot strength and degradation days"
          />
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white border border-[#DFE7E1] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DFE7E1] bg-[#F7F9F7] text-xs font-medium text-[#53685B]">
                <th className="py-3 px-4">Batch</th>
                <th className="py-3 px-4 text-right">Weight</th>
                <th className="py-3 px-4 text-right">Water Abs.</th>
                <th className="py-3 px-4 text-right">Strength</th>
                <th className="py-3 px-4 text-right">Degradation</th>
                <th className="py-3 px-4 text-right">Soil Moist.</th>
                <th className="py-3 px-4 text-right">Germination</th>
                <th className="py-3 px-4 text-right">Growth Rate</th>
                <th className="py-3 px-4">Grade</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE] text-sm">
              {tests.map((t) => (
                <tr key={t.id} className="hover:bg-[#FAFBF9]">
                  <td className="py-3 px-4">
                    <div className="font-mono text-xs font-semibold text-[#14532D]">
                      {t.batchCode}
                    </div>
                    <div className="text-xs text-[#5A6D62]">{t.potName}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{t.potWeightG} g</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {t.waterAbsorptionPct}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                    {t.potStrengthN} N
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {t.degradationDays} d
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {t.soilMoisturePct}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#14532D]">
                    {t.germinationRatePct}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {t.seedlingGrowthRateMmDay} mm/d
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F1E17]">
                    {t.overallGrade}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => openEdit(t)}
                        className="p-1.5 text-[#4A5D52] hover:text-[#14532D] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {confirmDeleteId === t.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleDelete(t.id)}
                            className="px-2 py-1 text-xs bg-red-600 text-white rounded cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs text-[#4A5D52] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(t.id)}
                          className="p-1.5 text-[#5A6D62] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
