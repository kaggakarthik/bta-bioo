export interface AppUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: string;
  department: string;
}

export interface AppSettings {
  id: number;
  projectTitle: string;
  institution: string;
  department: string;
  leadResearcher: string;
  currencySymbol: string;
  defaultHeightMm: number;
  defaultTopDiameterMm: number;
  defaultBottomDiameterMm: number;
  defaultWallThicknessMm: number;
  targetGerminationPct: number;
  targetStrengthN: number;
}

export interface Material {
  id: number;
  name: string;
  category: 'waste_paper' | 'natural_fibre' | 'binder' | 'water_additive' | string;
  quantity: number;
  unit: string;
  unitCost: number;
  reorderLevel: number;
  supplier: string;
  notes: string;
  consumedQuantity: number;
  stockValue: number;
}

export interface BatchMaterialItem {
  id: number;
  batchId: number;
  materialId: number;
  materialName: string;
  category: string;
  quantityUsed: number;
  unit: string;
  costAtUse: number;
}

export interface FabricationStep {
  id: number;
  batchId: number;
  stepNumber: number;
  stepName: string;
  status: 'pending' | 'in_progress' | 'completed' | string;
  operatorName: string;
  durationMinutes: number;
  notes: string;
  completedAt: string;
}

export interface FabricationBatch {
  id: number;
  batchCode: string;
  potName: string;
  potShape: string;
  heightMm: number;
  topDiameterMm: number;
  bottomDiameterMm: number;
  wallThicknessMm: number;
  quantityProduced: number;
  fabricationDate: string;
  dryingMethod: string;
  dryingHours: number;
  status: 'planned' | 'in_progress' | 'completed' | 'tested' | string;
  notes: string;
  materials: BatchMaterialItem[];
  steps: FabricationStep[];
  completedStepsCount: number;
  latestTest: QualityTest | null;
  costSummary: ProductionCost | null;
}

export interface GrowthRecord {
  id: number;
  seedlingId: number;
  recordDate: string;
  daysAfterPlanting: number;
  heightCm: number;
  leafCount: number;
  wateringAmountMl: number;
  growthStage: string;
  healthCondition: string;
  notes: string;
}

export interface Seedling {
  id: number;
  seedlingCode: string;
  seedlingName: string;
  plantType: string;
  batchId: number | null;
  batchCode: string | null;
  batchPotName: string | null;
  potMaterialLabel: string;
  plantingDate: string;
  wateringFrequency: string;
  sunlightExposure: string;
  status: string;
  notes: string;
  growthRecords: GrowthRecord[];
  latestHeightCm: number;
  latestLeafCount: number;
  latestStage: string;
}

export interface QualityTest {
  id: number;
  batchId: number;
  batchCode?: string;
  potName?: string;
  testDate: string;
  potWeightG: number;
  waterAbsorptionPct: number;
  potStrengthN: number;
  degradationDays: number;
  soilMoisturePct: number;
  germinationRatePct: number;
  seedlingGrowthRateMmDay: number;
  overallGrade: string;
  testedBy: string;
  notes: string;
}

export interface ProductionCost {
  id: number;
  batchId: number;
  batchCode?: string;
  potName?: string;
  quantityProduced?: number;
  rawMaterialCost: number;
  labourCost: number;
  energyOverheadCost: number;
  mouldingMaintenanceCost: number;
  totalProductionCost: number;
  costPerPot: number;
  costDate: string;
  notes: string;
}

export interface DashboardSummary {
  kpis: {
    totalPotsFabricated: number;
    totalRawMaterialsCount: number;
    totalSolidMaterialsKg: number;
    totalInventoryValue: number;
    lowStockCount: number;
    totalSeedlingsMonitored: number;
    totalBatchesCount: number;
    avgPotCost: number;
    avgGerminationRate: number;
    avgStrengthN: number;
  };
  settings: AppSettings;
  latestBatches: FabricationBatch[];
  materialConsumption: Array<{
    name: string;
    category: string;
    unit: string;
    consumed: number;
    available: number;
  }>;
  qualityComparison: QualityTest[];
  seedlingGrowthOverview: Array<{
    id: number;
    seedlingCode: string;
    seedlingName: string;
    plantType: string;
    batchCode: string | null;
    potMaterialLabel: string;
    status: string;
    growthRecords: GrowthRecord[];
  }>;
  costComparison: ProductionCost[];
}

export type PageId =
  | 'dashboard'
  | 'materials'
  | 'fabrication'
  | 'seedlings'
  | 'testing'
  | 'costs'
  | 'reports'
  | 'settings';
