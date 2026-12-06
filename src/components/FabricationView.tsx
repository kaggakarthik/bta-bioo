import React, { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Clock, Plus, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AppSettings, FabricationBatch, FabricationStep, Material } from '../types';

interface FabricationViewProps {
  batches: FabricationBatch[];
  materials: Material[];
  settings: AppSettings;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function FabricationView({
  batches,
  materials,
  settings,
  onRefresh,
  onNotify,
}: FabricationViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(
    batches[0]?.id ?? null,
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [batchForm, setBatchForm] = useState({
    batchCode: `BATCH-00${batches.length + 1}`,
    potName: 'Coir-Paper Eco Pot',
    potShape: 'Truncated Cone',
    heightMm: String(settings.defaultHeightMm || 85),
    topDiameterMm: String(settings.defaultTopDiameterMm || 80),
    bottomDiameterMm: String(settings.defaultBottomDiameterMm || 55),
    wallThicknessMm: String(settings.defaultWallThicknessMm || 3.5),
    quantityProduced: '30',
    fabricationDate: new Date().toISOString().slice(0, 10),
    dryingMethod: 'Solar + Hot Air Oven (60°C)',
    dryingHours: '18',
    notes: '',
  });

  const [materialInputs, setMaterialInputs] = useState<Record<number, string>>({});

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
      const matchesSearch =
        !q ||
        b.batchCode.toLowerCase().includes(q) ||
        b.potName.toLowerCase().includes(q) ||
        b.notes.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [batches, search, statusFilter]);

  const activeBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) || filteredBatches[0] || null,
    [batches, selectedBatchId, filteredBatches],
  );

  // Engineering material requirement calculator based on frustum lateral+base surface area * wall thickness
  const calculateRecommendedRecipe = () => {
    const h = Number(batchForm.heightMm) || 85;
    const r1 = (Number(batchForm.topDiameterMm) || 80) / 2;
    const r2 = (Number(batchForm.bottomDiameterMm) || 55) / 2;
    const t = Number(batchForm.wallThicknessMm) || 3.5;
    const qty = Math.max(1, Number(batchForm.quantityProduced) || 30);

    // Frustum slant height & wall volume in cm3
    const slant = Math.sqrt(h * h + Math.pow(r1 - r2, 2));
    const lateralAreaMm2 = Math.PI * (r1 + r2) * slant;
    const baseAreaMm2 = Math.PI * r2 * r2;
    const volumeCm3PerPot = ((lateralAreaMm2 + baseAreaMm2) * t) / 1000;
    const dryMassKgTotal = (volumeCm3PerPot * 0.42 * qty) / 1000; // ~0.42 g/cm3 dry composite density

    const nextInputs: Record<number, string> = {};
    for (const m of materials) {
      if (m.category === 'waste_paper') {
        nextInputs[m.id] = (dryMassKgTotal * 0.55).toFixed(2);
      } else if (m.category === 'natural_fibre' && m.name.toLowerCase().includes('coir')) {
        nextInputs[m.id] = (dryMassKgTotal * 0.35).toFixed(2);
      } else if (m.category === 'binder') {
        nextInputs[m.id] = (dryMassKgTotal * 0.1).toFixed(2);
      } else if (m.category === 'water_additive') {
        nextInputs[m.id] = (dryMassKgTotal * 3.8).toFixed(1);
      }
    }
    setMaterialInputs(nextInputs);
    onNotify(
      `Calculated requirement: ~${dryMassKgTotal.toFixed(2)} kg dry composite + water for ${qty} pots.`,
    );
  };

  const estimatedMaterialCost = useMemo(() => {
    let total = 0;
    for (const m of materials) {
      const qty = Number(materialInputs[m.id] || 0);
      if (qty > 0) total += qty * m.unitCost;
    }
    return total;
  }, [materials, materialInputs]);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const materialsUsed = Object.entries(materialInputs)
      .map(([id, qty]) => ({ materialId: Number(id), quantityUsed: Number(qty) }))
      .filter((item) => item.quantityUsed > 0);

    if (materialsUsed.length === 0) {
      onNotify('Enter at least one raw material quantity (or click Auto-Calculate Recipe).', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiFetch<{ id: number; batchCode: string }>('/api/batches', {
        method: 'POST',
        body: JSON.stringify({
          ...batchForm,
          heightMm: Number(batchForm.heightMm),
          topDiameterMm: Number(batchForm.topDiameterMm),
          bottomDiameterMm: Number(batchForm.bottomDiameterMm),
          wallThicknessMm: Number(batchForm.wallThicknessMm),
          quantityProduced: Number(batchForm.quantityProduced),
          dryingHours: Number(batchForm.dryingHours),
          materialsUsed,
        }),
      });
      setShowCreateForm(false);
      setSelectedBatchId(created.id);
      onNotify(`Fabrication batch ${created.batchCode} created and material stock updated.`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to create fabrication batch.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStepStatus = async (step: FabricationStep, nextStatus: string) => {
    try {
      await apiFetch(`/api/fabrication-steps/${step.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      onNotify(`Step ${step.stepNumber} marked as ${nextStatus.replace('_', ' ')}.`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to update step status.', 'error');
    }
  };

  const handleDeleteBatch = async (id: number) => {
    try {
      await apiFetch(`/api/batches/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      if (selectedBatchId === id) setSelectedBatchId(null);
      onNotify('Fabrication batch deleted.');
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to delete batch.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-[#DFE7E1] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F1E17]">
            Biodegradable Pot Fabrication & Workflow
          </h2>
          <p className="text-sm text-[#4A5D52]">
            Design pot dimensions, allocate waste paper and natural fibre blends, and record all 7 production stages.
          </p>
        </div>

        <button
          onClick={() => {
            setBatchForm((prev) => ({
              ...prev,
              batchCode: `BATCH-00${batches.length + 1}`,
            }));
            setShowCreateForm((v) => !v);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Fabrication Batch</span>
        </button>
      </div>

      {/* Create Batch Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateBatch}
          className="bg-white border border-[#14532D]/30 rounded-xl p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-[#EEF2EE] pb-3">
            <h3 className="text-base font-semibold text-[#0F1E17]">
              Design New Seedling Pot Batch
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="p-1.5 text-[#5A6D62] hover:text-[#0F1E17] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Batch Code *</label>
              <input
                type="text"
                required
                value={batchForm.batchCode}
                onChange={(e) => setBatchForm({ ...batchForm, batchCode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Pot Name *</label>
              <input
                type="text"
                required
                value={batchForm.potName}
                onChange={(e) => setBatchForm({ ...batchForm, potName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Pot Shape</label>
              <select
                value={batchForm.potShape}
                onChange={(e) => setBatchForm({ ...batchForm, potShape: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
              >
                <option value="Truncated Cone">Truncated Cone</option>
                <option value="Cylindrical Taper">Cylindrical Taper</option>
                <option value="Square Nursery Cell">Square Nursery Cell</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Production Quantity *
              </label>
              <input
                type="number"
                min="1"
                required
                value={batchForm.quantityProduced}
                onChange={(e) => setBatchForm({ ...batchForm, quantityProduced: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Height (mm)</label>
              <input
                type="number"
                step="0.5"
                value={batchForm.heightMm}
                onChange={(e) => setBatchForm({ ...batchForm, heightMm: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Top Diameter (mm)
              </label>
              <input
                type="number"
                step="0.5"
                value={batchForm.topDiameterMm}
                onChange={(e) => setBatchForm({ ...batchForm, topDiameterMm: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Bottom Diameter (mm)
              </label>
              <input
                type="number"
                step="0.5"
                value={batchForm.bottomDiameterMm}
                onChange={(e) => setBatchForm({ ...batchForm, bottomDiameterMm: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Wall Thickness (mm)
              </label>
              <input
                type="number"
                step="0.1"
                value={batchForm.wallThicknessMm}
                onChange={(e) => setBatchForm({ ...batchForm, wallThicknessMm: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Fabrication Date *
              </label>
              <input
                type="date"
                required
                value={batchForm.fabricationDate}
                onChange={(e) => setBatchForm({ ...batchForm, fabricationDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Drying Method</label>
              <input
                type="text"
                value={batchForm.dryingMethod}
                onChange={(e) => setBatchForm({ ...batchForm, dryingMethod: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Drying Time (hours)
              </label>
              <input
                type="number"
                step="0.5"
                value={batchForm.dryingHours}
                onChange={(e) => setBatchForm({ ...batchForm, dryingHours: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Notes</label>
              <input
                type="text"
                value={batchForm.notes}
                onChange={(e) => setBatchForm({ ...batchForm, notes: e.target.value })}
                placeholder="Fibre ratio or press pressure"
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
          </div>

          {/* Material Allocation Calculator */}
          <div className="border-t border-[#EEF2EE] pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#0F1E17]">
                  Raw Material Blend & Requirement Calculator
                </h4>
                <p className="text-xs text-[#5A6D62]">
                  Quantities entered below are automatically deducted from lab stock upon batch creation.
                </p>
              </div>
              <button
                type="button"
                onClick={calculateRecommendedRecipe}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#F1F5F2] hover:bg-[#E4ECE6] text-[#14532D] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Calculator className="w-4 h-4" />
                <span>Auto-Calculate Recipe</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {materials.map((m) => (
                <div
                  key={m.id}
                  className="border border-[#DFE7E1] rounded-lg p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0F1E17] truncate">{m.name}</p>
                    <p className="text-xs text-[#5A6D62] font-mono tabular-nums">
                      Stock: {m.quantity} {m.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max={m.quantity}
                      placeholder="0"
                      value={materialInputs[m.id] || ''}
                      onChange={(e) =>
                        setMaterialInputs({ ...materialInputs, [m.id]: e.target.value })
                      }
                      className="w-20 px-2 py-1.5 text-sm border border-[#DFE7E1] rounded font-mono text-right"
                    />
                    <span className="text-xs text-[#5A6D62] w-6">{m.unit}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EEF2EE]">
              <p className="text-sm text-[#4A5D52]">
                Estimated Raw Material Cost:{' '}
                <span className="font-mono font-semibold text-[#0F1E17] tabular-nums">
                  {settings.currencySymbol}
                  {estimatedMaterialCost.toFixed(2)}
                </span>
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 text-sm text-[#4A5D52] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Creating Batch...' : 'Create Fabrication Batch'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Search + Split Layout (Batch History List + 7-Step Workflow Inspector) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#DFE7E1] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-4 h-4 text-[#5A6D62] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter batches..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
            >
              <option value="all">All Status</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="tested">Tested</option>
            </select>
          </div>

          <div className="divide-y divide-[#EEF2EE]">
            {filteredBatches.map((batch) => {
              const isSelected = activeBatch?.id === batch.id;
              return (
                <div
                  key={batch.id}
                  onClick={() => setSelectedBatchId(batch.id)}
                  className={`py-3.5 px-3 -mx-3 rounded-lg cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#F1F5F2]' : 'hover:bg-[#FAFBF9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#14532D]">
                      {batch.batchCode}
                    </span>
                    <span className="text-xs text-[#5A6D62] font-mono tabular-nums">
                      {batch.fabricationDate}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-[#0F1E17] truncate">
                      {batch.potName}
                    </span>
                    <span className="text-xs font-mono text-[#4A5D52] tabular-nums shrink-0">
                      {batch.quantityProduced} pots · {batch.completedStepsCount}/7 steps
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#5A6D62] flex items-center gap-2">
                    <span>
                      {batch.heightMm}×{batch.topDiameterMm}/{batch.bottomDiameterMm} mm
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{batch.status.replace('_', ' ')}</span>
                  </div>
                </div>
              );
            })}
            {filteredBatches.length === 0 && (
              <p className="py-8 text-center text-sm text-[#5A6D62]">
                No fabrication batches found.
              </p>
            )}
          </div>
        </div>

        {/* Active Batch Detail & 7-Step Process Log */}
        <div className="lg:col-span-7 bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-6">
          {activeBatch ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EEF2EE] pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#14532D]">
                    {activeBatch.batchCode} · {activeBatch.potShape}
                  </p>
                  <h3 className="text-lg font-bold text-[#0F1E17] mt-0.5">
                    {activeBatch.potName}
                  </h3>
                  <p className="text-xs text-[#5A6D62] mt-1">
                    {activeBatch.heightMm} mm H × {activeBatch.topDiameterMm} mm Top Ø ×{' '}
                    {activeBatch.bottomDiameterMm} mm Base Ø · Wall {activeBatch.wallThicknessMm} mm
                    · {activeBatch.dryingMethod} ({activeBatch.dryingHours}h)
                  </p>
                </div>

                {confirmDeleteId === activeBatch.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDeleteBatch(activeBatch.id)}
                      className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-lg cursor-pointer"
                    >
                      Confirm Delete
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
                    onClick={() => setConfirmDeleteId(activeBatch.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5A6D62] hover:text-red-700 border border-[#DFE7E1] rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Batch</span>
                  </button>
                )}
              </div>

              {/* Allocated Materials */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#53685B] mb-2.5">
                  Composite Formulation & Raw Material Consumption
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeBatch.materials.map((bm) => (
                    <div
                      key={bm.id}
                      className="border border-[#EEF2EE] bg-[#FAFBF9] rounded-lg px-3.5 py-2.5 flex items-center justify-between text-sm"
                    >
                      <span className="font-medium text-[#0F1E17]">{bm.materialName}</span>
                      <span className="font-mono text-xs text-[#4A5D52] tabular-nums">
                        {bm.quantityUsed} {bm.unit} ({settings.currencySymbol}
                        {bm.costAtUse.toFixed(2)})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 7-Step Fabrication Workflow */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#53685B]">
                    7-Stage Fabrication Workflow
                  </h4>
                  <span className="font-mono text-xs text-[#14532D] font-medium tabular-nums">
                    {activeBatch.completedStepsCount} of 7 Completed
                  </span>
                </div>

                <div className="divide-y divide-[#EEF2EE] border border-[#DFE7E1] rounded-xl overflow-hidden">
                  {activeBatch.steps.map((step) => (
                    <div
                      key={step.id}
                      className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="font-mono text-xs font-semibold text-[#53685B] mt-0.5 w-5 shrink-0">
                          0{step.stepNumber}
                        </span>
                        <div>
                          <div className="text-sm font-medium text-[#0F1E17]">{step.stepName}</div>
                          <div className="text-xs text-[#5A6D62] mt-0.5">
                            {step.operatorName} · {step.durationMinutes} min
                            {step.notes ? ` · ${step.notes}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                        {step.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] mr-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Done
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#854D0E] mr-1">
                            <Clock className="w-3.5 h-3.5" />
                            {step.status === 'in_progress' ? 'Active' : 'Queued'}
                          </span>
                        )}

                        <select
                          value={step.status}
                          onChange={(e) => handleStepStatus(step, e.target.value)}
                          className="px-2.5 py-1 text-xs border border-[#DFE7E1] rounded bg-white text-[#112219] cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-[#5A6D62]">
              Select a batch from the list or create a new biodegradable pot batch to inspect its workflow.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
