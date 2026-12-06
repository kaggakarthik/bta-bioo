import React, { useMemo, useState } from 'react';
import { AlertTriangle, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Material } from '../types';

interface MaterialsViewProps {
  materials: Material[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  waste_paper: 'Waste Paper',
  natural_fibre: 'Natural Fibre',
  binder: 'Natural Binder',
  water_additive: 'Process Water & Additive',
};

export function MaterialsView({
  materials,
  currencySymbol,
  onRefresh,
  onNotify,
}: MaterialsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'name' | 'quantity' | 'cost'>('name');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    category: 'natural_fibre',
    quantity: '',
    unit: 'kg',
    unitCost: '',
    reorderLevel: '5',
    supplier: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials
      .filter((m) => {
        const matchCat = categoryFilter === 'all' || m.category === categoryFilter;
        const matchText =
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.supplier.toLowerCase().includes(q) ||
          m.notes.toLowerCase().includes(q);
        return matchCat && matchText;
      })
      .sort((a, b) => {
        if (sortBy === 'quantity') return b.quantity - a.quantity;
        if (sortBy === 'cost') return b.stockValue - a.stockValue;
        return a.name.localeCompare(b.name);
      });
  }, [materials, search, categoryFilter, sortBy]);

  const totalInventoryValue = useMemo(
    () => materials.reduce((sum, m) => sum + m.stockValue, 0),
    [materials],
  );
  const totalConsumedKg = useMemo(
    () =>
      materials
        .filter((m) => m.unit === 'kg')
        .reduce((sum, m) => sum + m.consumedQuantity, 0),
    [materials],
  );
  const lowStockCount = useMemo(
    () => materials.filter((m) => m.quantity <= m.reorderLevel).length,
    [materials],
  );

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: '',
      category: 'natural_fibre',
      quantity: '',
      unit: 'kg',
      unitCost: '',
      reorderLevel: '5',
      supplier: '',
      notes: '',
    });
    setShowForm(true);
  };

  const openEdit = (m: Material) => {
    setEditingId(m.id);
    setForm({
      name: m.name,
      category: m.category,
      quantity: String(m.quantity),
      unit: m.unit,
      unitCost: String(m.unitCost),
      reorderLevel: String(m.reorderLevel),
      supplier: m.supplier,
      notes: m.notes,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onNotify('Material name is required.', 'error');
      return;
    }
    const quantity = Number(form.quantity);
    const unitCost = Number(form.unitCost);
    const reorderLevel = Number(form.reorderLevel || 5);
    if (!Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(unitCost) || unitCost < 0) {
      onNotify('Please enter valid non-negative numbers for quantity and unit cost.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        quantity,
        unit: form.unit,
        unitCost,
        reorderLevel,
        supplier: form.supplier.trim() || 'Local Agro-Recycle Source',
        notes: form.notes.trim(),
      };
      if (editingId) {
        await apiFetch(`/api/materials/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onNotify(`Updated material "${payload.name}".`);
      } else {
        await apiFetch('/api/materials', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify(`Added material "${payload.name}" to inventory.`);
      }
      setShowForm(false);
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save material.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/materials/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      onNotify('Material removed from inventory.');
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Could not delete material.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Reference Photography & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 bg-white border border-[#DFE7E1] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#0F1E17]">Raw Material Inventory</h2>
            <p className="mt-1 text-sm text-[#4A5D52]">
              Track waste paper stock, natural agro-fibres (coconut coir, banana, jute), organic starch binders, and batch consumption.
            </p>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[#EEF2EE] pt-4">
            <div>
              <p className="text-xs text-[#53685B]">Total Stock Value</p>
              <p className="font-mono text-lg font-semibold text-[#0F1E17] tabular-nums">
                {currencySymbol}{totalInventoryValue.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#53685B]">Consumed (Solid)</p>
              <p className="font-mono text-lg font-semibold text-[#14532D] tabular-nums">
                {totalConsumedKg.toFixed(1)} kg
              </p>
            </div>
            <div>
              <p className="text-xs text-[#53685B]">Low Stock Alerts</p>
              <p className="font-mono text-lg font-semibold text-[#854D0E] tabular-nums">
                {lowStockCount}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-xl overflow-hidden border border-[#DFE7E1] bg-white">
          <img
            src="/src/assets/images/material_waste_paper_1796546880751.jpg"
            alt="Shredded waste paper and wet cellulosic pulp"
            referrerPolicy="no-referrer"
            className="w-full h-40 lg:h-full object-cover"
          />
        </div>

        <div className="lg:col-span-3 rounded-xl overflow-hidden border border-[#DFE7E1] bg-white">
          <img
            src="/src/assets/images/material_coir_fibre_1796546881638.jpg"
            alt="Natural coconut coir, banana, and jute fibres"
            referrerPolicy="no-referrer"
            className="w-full h-40 lg:h-full object-cover"
          />
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-[#DFE7E1] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[#5A6D62] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search material or supplier..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#DFE7E1] rounded-lg focus:outline-none focus:border-[#14532D]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white text-[#112219]"
          >
            <option value="all">All Categories</option>
            <option value="waste_paper">Waste Paper</option>
            <option value="natural_fibre">Natural Fibre</option>
            <option value="binder">Natural Binder</option>
            <option value="water_additive">Process Water & Additive</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'quantity' | 'cost')}
            className="px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white text-[#112219]"
          >
            <option value="name">Sort: Name</option>
            <option value="quantity">Sort: Stock Quantity</option>
            <option value="cost">Sort: Stock Value</option>
          </select>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Material</span>
        </button>
      </div>

      {/* Add / Edit Form Drawer */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#14532D]/30 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#EEF2EE] pb-3">
            <h3 className="text-base font-semibold text-[#0F1E17]">
              {editingId ? 'Edit Raw Material' : 'Register New Raw Material'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 text-[#5A6D62] hover:text-[#0F1E17] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Material Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Coconut Coir Fibre"
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
              >
                <option value="waste_paper">Waste Paper</option>
                <option value="natural_fibre">Natural Fibre</option>
                <option value="binder">Natural Binder</option>
                <option value="water_additive">Process Water & Additive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Available Quantity *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">Unit</label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
              >
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="L">L</option>
                <option value="mL">mL</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Unit Cost ({currencySymbol}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.unitCost}
                onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Reorder Threshold
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={form.reorderLevel}
                onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Source / Supplier
              </label>
              <input
                type="text"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                placeholder="e.g., Campus Paper Recycling Unit"
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-xs font-medium text-[#4A5D52] mb-1">
                Preparation & Fibre Notes
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g., Chopped to 15-25mm length, sun-dried"
                className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm font-medium text-[#4A5D52] hover:text-[#0F1E17] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Save Material'}
            </button>
          </div>
        </form>
      )}

      {/* Materials Table */}
      <div className="bg-white border border-[#DFE7E1] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DFE7E1] bg-[#F7F9F7] text-xs font-medium text-[#53685B]">
                <th className="py-3 px-4">Material</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Available</th>
                <th className="py-3 px-4 text-right">Consumed</th>
                <th className="py-3 px-4 text-right">Unit Cost</th>
                <th className="py-3 px-4 text-right">Stock Value</th>
                <th className="py-3 px-4">Stock Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE] text-sm">
              {filtered.map((m) => {
                const isLow = m.quantity <= m.reorderLevel;
                return (
                  <tr key={m.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#0F1E17]">{m.name}</div>
                      <div className="text-xs text-[#5A6D62]">{m.supplier}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4A5D52]">
                      {CATEGORY_LABELS[m.category] || m.category}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#0F1E17]">
                      {m.quantity} {m.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#53685B]">
                      {m.consumedQuantity} {m.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0F1E17]">
                      {currencySymbol}{m.unitCost.toFixed(2)}/{m.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#0F1E17]">
                      {currencySymbol}{m.stockValue.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Low Stock
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-[#14532D]">Adequate</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => openEdit(m)}
                          className="p-1.5 text-[#4A5D52] hover:text-[#14532D] cursor-pointer"
                          title="Edit material"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === m.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(m.id)}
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
                            onClick={() => setConfirmDeleteId(m.id)}
                            className="p-1.5 text-[#5A6D62] hover:text-red-700 cursor-pointer"
                            title="Delete material"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-[#5A6D62]">
                    No raw materials match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
