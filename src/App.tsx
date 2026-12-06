import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Coins,
  FileBarChart2,
  Hammer,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Sprout,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { apiFetch } from './lib/api';
import {
  AppUser,
  DashboardSummary,
  FabricationBatch,
  Material,
  PageId,
  ProductionCost,
  QualityTest,
  Seedling,
} from './types';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { MaterialsView } from './components/MaterialsView';
import { FabricationView } from './components/FabricationView';
import { SeedlingsView } from './components/SeedlingsView';
import { TestingView } from './components/TestingView';
import { CostsView } from './components/CostsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'materials', label: 'Raw Materials', icon: Layers },
  { id: 'fabrication', label: 'Fabrication', icon: Hammer },
  { id: 'seedlings', label: 'Seedling Monitor', icon: Sprout },
  { id: 'testing', label: 'Quality Testing', icon: ClipboardCheck },
  { id: 'costs', label: 'Cost Analysis', icon: Coins },
  { id: 'reports', label: 'Reports & Export', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function WorkspaceShell() {
  const { user, loading: authLoading, logout } = useAuth();
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(
    null,
  );

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [batches, setBatches] = useState<FabricationBatch[]>([]);
  const [seedlings, setSeedlings] = useState<Seedling[]>([]);
  const [tests, setTests] = useState<QualityTest[]>([]);
  const [costs, setCosts] = useState<ProductionCost[]>([]);
  const [profile, setProfile] = useState<AppUser | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const loadAllData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [dashRes, matsRes, batchRes, seedRes, testRes, costRes, profRes] = await Promise.all([
        apiFetch<DashboardSummary>('/api/dashboard'),
        apiFetch<Material[]>('/api/materials'),
        apiFetch<FabricationBatch[]>('/api/batches'),
        apiFetch<Seedling[]>('/api/seedlings'),
        apiFetch<QualityTest[]>('/api/quality-tests'),
        apiFetch<ProductionCost[]>('/api/costs'),
        apiFetch<{ user: AppUser | null }>('/api/profile'),
      ]);
      setDashboard(dashRes);
      setMaterials(matsRes);
      setBatches(batchRes);
      setSeedlings(seedRes);
      setTests(testRes);
      setCosts(costRes);
      setProfile(profRes.user);
    } catch (err: any) {
      setDataError(err?.message || 'Unable to fetch data from Cloud SQL database.');
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user, loadAllData]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] flex items-center justify-center text-sm text-[#4A5D52]">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];
  const currencySymbol = dashboard?.settings?.currencySymbol || '₹';

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#112219] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[256px] lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#DFE7E1]">
        <div className="px-6 py-5 border-b border-[#EEF2EE]">
          <span className="font-display text-lg font-bold tracking-tight text-[#14532D] whitespace-nowrap">
            BioPot Lab
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'text-[#3F5247] hover:bg-[#F1F5F2] hover:text-[#112219]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EEF2EE] space-y-2.5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#0F1E17] truncate">
              {profile?.name || user.displayName || 'Lab Researcher'}
            </p>
            <p className="text-xs text-[#5A6D62] truncate">{user.email}</p>
          </div>
          <button
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 border border-[#DFE7E1] rounded-lg text-xs font-medium text-[#4A5D52] hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white h-full flex flex-col border-r border-[#DFE7E1] z-10">
            <div className="px-5 py-4 border-b border-[#EEF2EE] flex items-center justify-between">
              <span className="font-display text-lg font-bold text-[#14532D]">BioPot Lab</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-[#4A5D52]"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActivePage(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#14532D] text-white' : 'text-[#3F5247]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-[256px] flex flex-col min-w-0">
        <header className="bg-white border-b border-[#DFE7E1] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#3F5247] hover:text-[#112219]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#5A6D62] hidden sm:inline">Biodegradable Pot Lab</span>
              <span className="text-[#94A3B8] hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F1E17] truncate">{activeNav.label}</span>
            </div>
          </div>

          <button
            onClick={loadAllData}
            disabled={loadingData}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 border border-[#DFE7E1] hover:bg-[#F1F5F2] rounded-lg text-xs font-medium text-[#112219] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Sync Data</span>
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1320px] w-full mx-auto space-y-6">
          {toast && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
                toast.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-[#ECF3EE] border-[#B7D4BF] text-[#14532D]'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast.message}</span>
              </div>
              <button
                onClick={() => setToast(null)}
                className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {dataError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800 flex items-center justify-between gap-4">
              <span>{dataError}</span>
              <button
                onClick={loadAllData}
                className="px-3 py-1.5 bg-red-700 text-white text-xs font-medium rounded-lg shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {!dashboard && loadingData ? (
            <div className="space-y-4">
              <div className="h-36 bg-white border border-[#DFE7E1] rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="h-24 bg-white border border-[#DFE7E1] rounded-xl animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activePage === 'dashboard' && dashboard && (
                <DashboardView data={dashboard} onNavigate={setActivePage} />
              )}
              {activePage === 'materials' && (
                <MaterialsView
                  materials={materials}
                  currencySymbol={currencySymbol}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}
              {activePage === 'fabrication' && dashboard && (
                <FabricationView
                  batches={batches}
                  materials={materials}
                  settings={dashboard.settings}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}
              {activePage === 'seedlings' && (
                <SeedlingsView
                  seedlings={seedlings}
                  batches={batches}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}
              {activePage === 'testing' && (
                <TestingView
                  tests={tests}
                  batches={batches}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}
              {activePage === 'costs' && (
                <CostsView
                  costs={costs}
                  batches={batches}
                  currencySymbol={currencySymbol}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}
              {activePage === 'reports' && dashboard && (
                <ReportsView
                  settings={dashboard.settings}
                  materials={materials}
                  batches={batches}
                  seedlings={seedlings}
                  tests={tests}
                  costs={costs}
                  onNotify={notify}
                />
              )}
              {activePage === 'settings' && dashboard && (
                <SettingsView
                  settings={dashboard.settings}
                  profile={profile}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceShell />
    </AuthProvider>
  );
}
