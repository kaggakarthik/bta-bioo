import React, { useState } from 'react';
import { LogOut, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { AppSettings, AppUser } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  profile: AppUser | null;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SettingsView({
  settings,
  profile,
  onRefresh,
  onNotify,
}: SettingsViewProps) {
  const { user, logout } = useAuth();
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [form, setForm] = useState({
    projectTitle: settings.projectTitle,
    institution: settings.institution,
    department: settings.department,
    leadResearcher: settings.leadResearcher,
    currencySymbol: settings.currencySymbol,
    defaultHeightMm: String(settings.defaultHeightMm),
    defaultTopDiameterMm: String(settings.defaultTopDiameterMm),
    defaultBottomDiameterMm: String(settings.defaultBottomDiameterMm),
    defaultWallThicknessMm: String(settings.defaultWallThicknessMm),
    targetGerminationPct: String(settings.targetGerminationPct),
    targetStrengthN: String(settings.targetStrengthN),
  });

  const [profileForm, setProfileForm] = useState({
    name: profile?.name || user?.displayName || '',
    role: profile?.role || 'researcher',
    department: profile?.department || settings.department,
  });

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiFetch('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          defaultHeightMm: Number(form.defaultHeightMm),
          defaultTopDiameterMm: Number(form.defaultTopDiameterMm),
          defaultBottomDiameterMm: Number(form.defaultBottomDiameterMm),
          defaultWallThicknessMm: Number(form.defaultWallThicknessMm),
          targetGerminationPct: Number(form.targetGerminationPct),
          targetStrengthN: Number(form.targetStrengthN),
        }),
      });
      onNotify('Project configuration and benchmark targets saved.');
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      onNotify('Researcher profile updated.');
      await onRefresh();
    } catch (err: any) {
      onNotify(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-[#DFE7E1] rounded-xl p-6">
        <h2 className="text-xl font-bold text-[#0F1E17]">Project & Lab Settings</h2>
        <p className="text-sm text-[#4A5D52] mt-1">
          Configure college project metadata, default pot mould geometry, and quality test benchmark thresholds.
        </p>
      </div>

      {/* Project Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-5"
      >
        <h3 className="text-base font-semibold text-[#0F1E17] border-b border-[#EEF2EE] pb-3">
          Engineering Project & Mould Defaults
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">
              Project Title
            </label>
            <input
              type="text"
              required
              value={form.projectTitle}
              onChange={(e) => setForm({ ...form, projectTitle: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Institution</label>
            <input
              type="text"
              value={form.institution}
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Department</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">
              Lead Researcher / Team
            </label>
            <input
              type="text"
              value={form.leadResearcher}
              onChange={(e) => setForm({ ...form, leadResearcher: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">
              Currency Symbol
            </label>
            <select
              value={form.currencySymbol}
              onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg bg-white"
            >
              <option value="₹">INR (₹)</option>
              <option value="$">USD ($)</option>
              <option value="€">EUR (€)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-[#EEF2EE]">
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Height (mm)</label>
            <input
              type="number"
              step="0.5"
              value={form.defaultHeightMm}
              onChange={(e) => setForm({ ...form, defaultHeightMm: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Top Ø (mm)</label>
            <input
              type="number"
              step="0.5"
              value={form.defaultTopDiameterMm}
              onChange={(e) => setForm({ ...form, defaultTopDiameterMm: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Base Ø (mm)</label>
            <input
              type="number"
              step="0.5"
              value={form.defaultBottomDiameterMm}
              onChange={(e) => setForm({ ...form, defaultBottomDiameterMm: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Wall (mm)</label>
            <input
              type="number"
              step="0.1"
              value={form.defaultWallThicknessMm}
              onChange={(e) => setForm({ ...form, defaultWallThicknessMm: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Target Germ. %</label>
            <input
              type="number"
              value={form.targetGerminationPct}
              onChange={(e) => setForm({ ...form, targetGerminationPct: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Target Force (N)</label>
            <input
              type="number"
              value={form.targetStrengthN}
              onChange={(e) => setForm({ ...form, targetStrengthN: e.target.value })}
              className="w-full px-2.5 py-2 text-sm border border-[#DFE7E1] rounded-lg font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-5 py-2 bg-[#14532D] hover:bg-[#166534] text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{savingSettings ? 'Saving...' : 'Save Project Settings'}</span>
          </button>
        </div>
      </form>

      {/* Account & Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[#DFE7E1] rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#EEF2EE] pb-3">
          <h3 className="text-base font-semibold text-[#0F1E17]">Researcher Account</h3>
          <span className="font-mono text-xs text-[#5A6D62]">{user?.email}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Full Name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Role</label>
            <input
              type="text"
              value={profileForm.role}
              onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4A5D52] mb-1">Lab Group</label>
            <input
              type="text"
              value={profileForm.department}
              onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DFE7E1] rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#DFE7E1] text-sm font-medium text-[#4A5D52] hover:text-red-700 rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>

          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2 bg-[#F1F5F2] hover:bg-[#E4ECE6] text-[#14532D] text-sm font-semibold rounded-lg cursor-pointer"
          >
            {savingProfile ? 'Updating...' : 'Update Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
