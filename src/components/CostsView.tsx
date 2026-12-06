import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { FabricationBatch, ProductionCost } from '../types';
import { ChartCanvas } from './ChartCanvas';

interface CostsViewProps {
  costs: ProductionCost[];
  batches: FabricationBatch[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function CostsView({
  costs,
  batches,
  currencySymbol,
  onRefresh,
  onNotify,
}: CostsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    batchId: batches[0]?.id ? String(batches[0].id) : '',
    rawMaterialCost: '200',
    labourCost: '140',
    energyOverheadCost: '40',
    mouldingMaintenanceCost: '20',
    costDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const totals = useMemo(() => {
    const totalSpend = costs.reduce((s, c) => s + c.totalProductionCost, 0);
    const totalPots = costs.reduce((s, c) => s + (c.quantityProduced || 0), 0);
    const avgPerPot = totalPots > 0 ? totalSpend / totalPots : 0;
    const rawTotal = costs.reduce((s, c) => s + c.rawMaterialCost, 0);
    return { totalSpend, totalPots, avgPerPot, rawTotal };
  }, [costs]);

  const stackedChartConfig = useMemo(() => {
    return {
      type: 'bar' as const,
      data: {
        labels: costs.map((c) => `${c.batchCode || `Batch ${c.batchId}`} (${c.potName || ''})`),
        datasets: [
          {
            label: 'Raw Materials',
            data: costs.map((c) => c.rawMaterialCost),
            backgroundColor: '#14532D',
            borderRadius: 3,
          },
          {
            label: 'Labour',
            data: costs.map((c) => c.labourCost),
            backgroundColor: '#A16207',
            borderRadius: 3,
          },
          {
            label: 'Drying Energy & Overhead',
            data: costs.map((c) => c.energyOverheadCost),
            backgroundColor: '#4D7C0F',
            borderRadius: 3,
          },
          {
            label: 'Mould Maintenance',
            data: costs.map((c) => c.mouldingMaintenanceCost),
            backgroundColor: '#94A3B8',
            borderRadius: 3,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom' as const, labels: { boxWidth: 12 } },
        },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: { stacked: true, beginAtZero: true, grid: { color: '#EEF2EE' } },
        },
      },
    };
  }, [costs]);

  const openEdit = (c: ProductionCost) => {
    setEditingId(c.id);
    setForm({
      batchId: String(c.batchId),
      rawMaterialCost: String(c.rawMaterialCost),
      labourCost: String(c.labourCost),
      energyOverheadCost: String(c.energyOverheadCost),
      mouldingMaintenanceCost: String(c.mouldingMaintenanceCost),
      costDate: c.costDate,
      notes: c.notes,
    });
    setShowForm(true);
  };

  const openCreate = () => {
    setEditingId(null);
    const firstBatch = batches[0];
    const autoRaw = firstBatch
      ? firstBatch.materials.reduce((sum, m) => sum + m.costAtUse, 0)
      : 200;
    setForm({
      batchId: firstBatch ? String(firstBatch.id) : '',
      rawMaterialCost: autoRaw.toFixed(2),
      labourCost: '140',
      energyOverheadCost: '40',
      mouldingMaintenanceCost: '20',
      costDate: new Date().toISOString().slice(0, 10),
      notes: '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/costs', {
        method: 'POST',
        body: JSON.stringify({
          id: editingId || undefined,
          batchId: Number(form.batchId),
          rawMaterialCost: Number(form.rawMaterialCost),
          labourCost: Number(form.labourCost),
          energyOverheadCost: Number(form.energyOverheadCost),
          mouldingMaintenanceCost: Number(form.mouldingMaintenanceCost),
          costDate: form.costDate,
          notes: form.notes,
        }),
      });
      setShowForm(false);
      onNotify(editingId ? 'Production cost updated.' : 'Production cost record saved.');
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save production cost.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/costs/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      onNotify('Cost record deleted.');
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to delete cost record.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DFE7E1] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F1E17]">Cost Analysis & Unit Economics</h2>
          <p className="text-sm text-[#4A5D52]">
            Compare raw fibre material cost, labour, oven drying overhead, and unit cost per fabricated pot.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Record Cost Entry</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DFE7E1] rounded-xl p-5">
          <p className="text-xs font-medium text-[#53685B]">Total Production Spend</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F1E17] tabular-nums">
            {currencySymbol}{totals.totalSpend.toFixed(2)}
          </p>
        </div>
        <div className="bg-white border border-[#DFE7E1] rounded-xl p-5">
          <p className="text-xs font-medium text-[#53685B]">Total Raw Material Share</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#14532D] tabular-nums">
            {currencySymbol}{totals.rawTotal.toFixed(2)}
          </p>
        </div>
        <div className="bg-white border border-[#DFE7E1] rounded-xl p-5">
          <p className="text-xs font-medium text-[#53685B]">Weighted Average Cost / Pot</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#854D0E] tabular-nums">
            {currencySymbol}{totals.avgPerPot.toFixed(2)}
          </p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#14532D]/30 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#EEF2EE] pb-3">
            <h3 className="text-base font-semibold text-[#0F1E17]">
              {editingId ? 'Edit Batch Production Cost' : 'Add Production Cost Breakdown'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-[#5A6D62] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Batch *</label>
              <select
                value={form.batchId}
                onChange={(e) => setForm({ ...form, batchId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode} — {b.potName} ({b.quantityProduced} pots)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Raw Material Cost ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.rawMaterialCost}
                onChange={(e) => setForm({ ...form, rawMaterialCost: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Labour Cost ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.labourCost}
                onChange={(e) => setForm({ ...form, labourCost: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Energy & Drying Overhead ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.energyOverheadCost}
                onChange={(e) => setForm({ ...form, energyOverheadCost: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Mould Maintenance ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.mouldingMaintenanceCost}
                onChange={(e) => setForm({ ...form, mouldingMaintenanceCost: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Cost Date *</label>
              <input
                type="date"
                required
                value={form.costDate}
                onChange={(e) => setForm({ ...form, costDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Notes</label>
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
              {submitting ? 'Saving...' : 'Save Cost Breakdown'}
            </button>
          </div>
        </form>
      )}

      {/* Stacked Cost Chart */}
      <div className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-3">
        <h3 className="text-base font-semibold text-[#0F1E17]">
          Production Cost Structure by Pot Design
        </h3>
        <ChartCanvas
          config={stackedChartConfig}
          height={250}
          ariaLabel="Stacked bar chart of raw material, labour, and energy production costs"
        />
      </div>

      {/* Cost Table */}
      <div className="bg-white border border-[#DFE7E1] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DFE7E1] bg-[#F7F9F7] text-xs font-medium text-[#53685B]">
                <th className="py-3 px-4">Batch & Design</th>
                <th className="py-3 px-4 text-right">Pots</th>
                <th className="py-3 px-4 text-right">Raw Material</th>
                <th className="py-3 px-4 text-right">Labour</th>
                <th className="py-3 px-4 text-right">Overhead</th>
                <th className="py-3 px-4 text-right">Total Cost</th>
                <th className="py-3 px-4 text-right">Cost / Pot</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE] text-sm">
              {costs.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAFBF9]">
                  <td className="py-3 px-4">
                    <div className="font-mono text-xs font-semibold text-[#14532D]">
                      {c.batchCode}
                    </div>
                    <div className="text-xs text-[#5A6D62]">{c.potName}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {c.quantityProduced}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {currencySymbol}{c.rawMaterialCost.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {currencySymbol}{c.labourCost.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {currencySymbol}{(c.energyOverheadCost + c.mouldingMaintenanceCost).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                    {currencySymbol}{c.totalProductionCost.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#14532D]">
                    {currencySymbol}{c.costPerPot.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => openEdit(c)}
                        className="p-1.5 text-[#4A5D52] hover:text-[#14532D] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {confirmDeleteId === c.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleDelete(c.id)}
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
                          onClick={() => setConfirmDeleteId(c.id)}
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
