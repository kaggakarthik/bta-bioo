import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';
import {
  createBatch,
  createGrowthRecord,
  createMaterial,
  createOrUpdateProductionCost,
  createQualityTest,
  createSeedling,
  deleteBatch,
  deleteGrowthRecord,
  deleteMaterial,
  deleteProductionCost,
  deleteQualityTest,
  deleteSeedling,
  getDashboardSummary,
  getSettings,
  getUserById,
  listBatches,
  listMaterials,
  listProductionCosts,
  listQualityTests,
  listSeedlings,
  updateBatch,
  updateFabricationStep,
  updateMaterial,
  updateQualityTest,
  updateSeedling,
  updateSettings,
  updateUserProfile,
} from './src/db/repository.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

// Public health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'biopot-lab-api' });
});

// Authenticated user & settings endpoints
app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUserId ? await getUserById(req.dbUserId) : null;
    res.json({ user });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load profile' });
  }
});

app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUserId) {
      return res.status(401).json({ error: 'User profile not found' });
    }
    const { name, role, department } = req.body || {};
    const updated = await updateUserProfile(req.dbUserId, {
      ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
      ...(typeof role === 'string' && role.trim() ? { role: role.trim() } : {}),
      ...(typeof department === 'string' && department.trim()
        ? { department: department.trim() }
        : {}),
    });
    res.json({ user: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update profile' });
  }
});

app.get('/api/settings', requireAuth, async (_req, res) => {
  try {
    const settings = await getSettings();
    res.json(settings);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load settings' });
  }
});

app.put('/api/settings', requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    const updated = await updateSettings({
      ...(typeof b.projectTitle === 'string' ? { projectTitle: b.projectTitle.trim() } : {}),
      ...(typeof b.institution === 'string' ? { institution: b.institution.trim() } : {}),
      ...(typeof b.department === 'string' ? { department: b.department.trim() } : {}),
      ...(typeof b.leadResearcher === 'string'
        ? { leadResearcher: b.leadResearcher.trim() }
        : {}),
      ...(typeof b.currencySymbol === 'string'
        ? { currencySymbol: b.currencySymbol.trim() }
        : {}),
      ...(Number.isFinite(Number(b.defaultHeightMm))
        ? { defaultHeightMm: Number(b.defaultHeightMm) }
        : {}),
      ...(Number.isFinite(Number(b.defaultTopDiameterMm))
        ? { defaultTopDiameterMm: Number(b.defaultTopDiameterMm) }
        : {}),
      ...(Number.isFinite(Number(b.defaultBottomDiameterMm))
        ? { defaultBottomDiameterMm: Number(b.defaultBottomDiameterMm) }
        : {}),
      ...(Number.isFinite(Number(b.defaultWallThicknessMm))
        ? { defaultWallThicknessMm: Number(b.defaultWallThicknessMm) }
        : {}),
      ...(Number.isFinite(Number(b.targetGerminationPct))
        ? { targetGerminationPct: Number(b.targetGerminationPct) }
        : {}),
      ...(Number.isFinite(Number(b.targetStrengthN))
        ? { targetStrengthN: Number(b.targetStrengthN) }
        : {}),
    });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update settings' });
  }
});

// Dashboard summary endpoint
app.get('/api/dashboard', requireAuth, async (_req, res) => {
  try {
    const summary = await getDashboardSummary();
    res.json(summary);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load dashboard statistics' });
  }
});

// Module 1: Raw Materials CRUD
app.get('/api/materials', requireAuth, async (_req, res) => {
  try {
    const rows = await listMaterials();
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load materials' });
  }
});

app.post('/api/materials', requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.name || typeof b.name !== 'string' || !b.name.trim()) {
      return res.status(400).json({ error: 'Material name is required.' });
    }
    const quantity = Number(b.quantity);
    const unitCost = Number(b.unitCost);
    if (!Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(unitCost) || unitCost < 0) {
      return res.status(400).json({ error: 'Quantity and unit cost must be non-negative numbers.' });
    }
    const created = await createMaterial({
      name: b.name.trim(),
      category: String(b.category || 'natural_fibre'),
      quantity,
      unit: String(b.unit || 'kg'),
      unitCost,
      reorderLevel: Number.isFinite(Number(b.reorderLevel)) ? Number(b.reorderLevel) : 5,
      supplier: String(b.supplier || 'Campus Supply'),
      notes: String(b.notes || ''),
    });
    res.status(201).json(created);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to add material' });
  }
});

app.put('/api/materials/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid material ID.' });
    }
    const b = req.body || {};
    const updated = await updateMaterial(id, {
      ...(typeof b.name === 'string' && b.name.trim() ? { name: b.name.trim() } : {}),
      ...(typeof b.category === 'string' ? { category: b.category } : {}),
      ...(Number.isFinite(Number(b.quantity)) && Number(b.quantity) >= 0
        ? { quantity: Number(b.quantity) }
        : {}),
      ...(typeof b.unit === 'string' ? { unit: b.unit } : {}),
      ...(Number.isFinite(Number(b.unitCost)) && Number(b.unitCost) >= 0
        ? { unitCost: Number(b.unitCost) }
        : {}),
      ...(Number.isFinite(Number(b.reorderLevel))
        ? { reorderLevel: Number(b.reorderLevel) }
        : {}),
      ...(typeof b.supplier === 'string' ? { supplier: b.supplier } : {}),
      ...(typeof b.notes === 'string' ? { notes: b.notes } : {}),
    });
    if (!updated) return res.status(404).json({ error: 'Material not found.' });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update material' });
  }
});

app.delete('/api/materials/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid material ID.' });
    }
    const deleted = await deleteMaterial(id);
    if (!deleted) return res.status(404).json({ error: 'Material not found.' });
    res.json({ deleted });
  } catch (error: any) {
    res.status(409).json({ error: error.message || 'Cannot delete referenced material' });
  }
});

// Module 2: Fabrication Batches & Steps
app.get('/api/batches', requireAuth, async (_req, res) => {
  try {
    const rows = await listBatches();
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load batches' });
  }
});

app.post('/api/batches', requireAuth, async (req: AuthRequest, res) => {
  try {
    const b = req.body || {};
    if (!b.batchCode || !b.potName || !b.fabricationDate) {
      return res.status(400).json({
        error: 'Batch code, pot name, and fabrication date are required.',
      });
    }
    const quantityProduced = Number(b.quantityProduced);
    if (!Number.isInteger(quantityProduced) || quantityProduced <= 0) {
      return res.status(400).json({ error: 'Production quantity must be a positive integer.' });
    }
    const materialsUsed = Array.isArray(b.materialsUsed)
      ? b.materialsUsed
          .map((m: any) => ({
            materialId: Number(m.materialId),
            quantityUsed: Number(m.quantityUsed),
          }))
          .filter((m: any) => Number.isInteger(m.materialId) && m.quantityUsed > 0)
      : [];

    if (materialsUsed.length === 0) {
      return res.status(400).json({
        error: 'Select at least one raw material with a positive quantity.',
      });
    }

    const created = await createBatch(
      {
        batchCode: String(b.batchCode).trim(),
        potName: String(b.potName).trim(),
        potShape: String(b.potShape || 'Truncated Cone'),
        heightMm: Number(b.heightMm) || 85,
        topDiameterMm: Number(b.topDiameterMm) || 80,
        bottomDiameterMm: Number(b.bottomDiameterMm) || 55,
        wallThicknessMm: Number(b.wallThicknessMm) || 3.5,
        quantityProduced,
        fabricationDate: String(b.fabricationDate),
        dryingMethod: String(b.dryingMethod || 'Solar + Hot Air Oven (60°C)'),
        dryingHours: Number(b.dryingHours) || 18,
        notes: String(b.notes || ''),
        materialsUsed,
        operatorName: req.user?.name || req.user?.email || 'Lab Engineer',
      },
      req.dbUserId,
    );
    res.status(201).json(created);
  } catch (error: any) {
    const status = error.message?.startsWith('Insufficient stock') ? 400 : 500;
    res.status(status).json({ error: error.message || 'Failed to create fabrication batch' });
  }
});

app.put('/api/batches/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid batch ID.' });
    }
    const b = req.body || {};
    const updated = await updateBatch(id, {
      ...(typeof b.potName === 'string' && b.potName.trim() ? { potName: b.potName.trim() } : {}),
      ...(typeof b.potShape === 'string' ? { potShape: b.potShape } : {}),
      ...(Number.isFinite(Number(b.heightMm)) ? { heightMm: Number(b.heightMm) } : {}),
      ...(Number.isFinite(Number(b.topDiameterMm))
        ? { topDiameterMm: Number(b.topDiameterMm) }
        : {}),
      ...(Number.isFinite(Number(b.bottomDiameterMm))
        ? { bottomDiameterMm: Number(b.bottomDiameterMm) }
        : {}),
      ...(Number.isFinite(Number(b.wallThicknessMm))
        ? { wallThicknessMm: Number(b.wallThicknessMm) }
        : {}),
      ...(Number.isInteger(Number(b.quantityProduced))
        ? { quantityProduced: Number(b.quantityProduced) }
        : {}),
      ...(typeof b.fabricationDate === 'string' ? { fabricationDate: b.fabricationDate } : {}),
      ...(typeof b.dryingMethod === 'string' ? { dryingMethod: b.dryingMethod } : {}),
      ...(Number.isFinite(Number(b.dryingHours)) ? { dryingHours: Number(b.dryingHours) } : {}),
      ...(typeof b.status === 'string' ? { status: b.status } : {}),
      ...(typeof b.notes === 'string' ? { notes: b.notes } : {}),
    });
    if (!updated) return res.status(404).json({ error: 'Batch not found.' });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update batch' });
  }
});

app.delete('/api/batches/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid batch ID.' });
    }
    const deleted = await deleteBatch(id);
    if (!deleted) return res.status(404).json({ error: 'Batch not found.' });
    res.json({ deleted });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete batch' });
  }
});

app.put('/api/fabrication-steps/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid step ID.' });
    }
    const b = req.body || {};
    const updated = await updateFabricationStep(id, {
      ...(typeof b.status === 'string' ? { status: b.status } : {}),
      ...(typeof b.operatorName === 'string' ? { operatorName: b.operatorName } : {}),
      ...(Number.isFinite(Number(b.durationMinutes))
        ? { durationMinutes: Number(b.durationMinutes) }
        : {}),
      ...(typeof b.notes === 'string' ? { notes: b.notes } : {}),
      ...(typeof b.completedAt === 'string' ? { completedAt: b.completedAt } : {}),
    });
    if (!updated) return res.status(404).json({ error: 'Fabrication step not found.' });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update fabrication step' });
  }
});

// Module 3: Seedlings & Growth Monitoring
app.get('/api/seedlings', requireAuth, async (_req, res) => {
  try {
    const rows = await listSeedlings();
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load seedlings' });
  }
});

app.post('/api/seedlings', requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.seedlingCode || !b.seedlingName || !b.plantType || !b.plantingDate) {
      return res.status(400).json({
        error: 'Seedling code, name, plant type, and planting date are required.',
      });
    }
    const created = await createSeedling({
      seedlingCode: String(b.seedlingCode).trim(),
      seedlingName: String(b.seedlingName).trim(),
      plantType: String(b.plantType).trim(),
      batchId: b.batchId ? Number(b.batchId) : null,
      potMaterialLabel: String(b.potMaterialLabel || 'Coir + Waste Paper'),
      plantingDate: String(b.plantingDate),
      wateringFrequency: String(b.wateringFrequency || 'Twice daily'),
      sunlightExposure: String(b.sunlightExposure || '6 hrs greenhouse sun'),
      status: String(b.status || 'germinating'),
      notes: String(b.notes || ''),
    });
    res.status(201).json(created);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create seedling' });
  }
});

app.put('/api/seedlings/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid seedling ID.' });
    }
    const b = req.body || {};
    const updated = await updateSeedling(id, {
      ...(typeof b.seedlingName === 'string' && b.seedlingName.trim()
        ? { seedlingName: b.seedlingName.trim() }
        : {}),
      ...(typeof b.plantType === 'string' ? { plantType: b.plantType } : {}),
      ...(b.batchId !== undefined ? { batchId: b.batchId ? Number(b.batchId) : null } : {}),
      ...(typeof b.potMaterialLabel === 'string'
        ? { potMaterialLabel: b.potMaterialLabel }
        : {}),
      ...(typeof b.plantingDate === 'string' ? { plantingDate: b.plantingDate } : {}),
      ...(typeof b.wateringFrequency === 'string'
        ? { wateringFrequency: b.wateringFrequency }
        : {}),
      ...(typeof b.sunlightExposure === 'string'
        ? { sunlightExposure: b.sunlightExposure }
        : {}),
      ...(typeof b.status === 'string' ? { status: b.status } : {}),
      ...(typeof b.notes === 'string' ? { notes: b.notes } : {}),
    });
    if (!updated) return res.status(404).json({ error: 'Seedling not found.' });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update seedling' });
  }
});

app.delete('/api/seedlings/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid seedling ID.' });
    }
    const deleted = await deleteSeedling(id);
    if (!deleted) return res.status(404).json({ error: 'Seedling not found.' });
    res.json({ deleted });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete seedling' });
  }
});

app.post('/api/growth-records', requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    const seedlingId = Number(b.seedlingId);
    const heightCm = Number(b.heightCm);
    const leafCount = Number(b.leafCount);
    if (!Number.isInteger(seedlingId) || !b.recordDate || !Number.isFinite(heightCm)) {
      return res.status(400).json({
        error: 'Seedling ID, measurement date, and height (cm) are required.',
      });
    }
    const created = await createGrowthRecord({
      seedlingId,
      recordDate: String(b.recordDate),
      daysAfterPlanting: Number.isFinite(Number(b.daysAfterPlanting))
        ? Number(b.daysAfterPlanting)
        : undefined,
      heightCm,
      leafCount: Number.isInteger(leafCount) ? leafCount : 2,
      wateringAmountMl: Number.isFinite(Number(b.wateringAmountMl))
        ? Number(b.wateringAmountMl)
        : 40,
      growthStage: String(b.growthStage || 'Vegetative'),
      healthCondition: String(b.healthCondition || 'Healthy'),
      notes: String(b.notes || ''),
    });
    res.status(201).json(created);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to log growth record' });
  }
});

app.delete('/api/growth-records/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid growth record ID.' });
    }
    const deleted = await deleteGrowthRecord(id);
    if (!deleted) return res.status(404).json({ error: 'Growth record not found.' });
    res.json({ deleted });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete growth record' });
  }
});

// Module 4: Quality Testing
app.get('/api/quality-tests', requireAuth, async (_req, res) => {
  try {
    const rows = await listQualityTests();
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load quality tests' });
  }
});

app.post('/api/quality-tests', requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    const batchId = Number(b.batchId);
    if (!Number.isInteger(batchId) || !b.testDate) {
      return res.status(400).json({ error: 'Batch and test date are required.' });
    }
    const created = await createQualityTest({
      batchId,
      testDate: String(b.testDate),
      potWeightG: Number(b.potWeightG) || 0,
      waterAbsorptionPct: Number(b.waterAbsorptionPct) || 0,
      potStrengthN: Number(b.potStrengthN) || 0,
      degradationDays: Number(b.degradationDays) || 30,
      soilMoisturePct: Number(b.soilMoisturePct) || 0,
      germinationRatePct: Number(b.germinationRatePct) || 0,
      seedlingGrowthRateMmDay: Number(b.seedlingGrowthRateMmDay) || 0,
      overallGrade: String(b.overallGrade || 'Grade A'),
      testedBy: String(b.testedBy || 'QA Lab'),
      notes: String(b.notes || ''),
    });
    res.status(201).json(created);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to record quality test' });
  }
});

app.put('/api/quality-tests/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid test ID.' });
    }
    const b = req.body || {};
    const updated = await updateQualityTest(id, {
      ...(typeof b.testDate === 'string' ? { testDate: b.testDate } : {}),
      ...(Number.isFinite(Number(b.potWeightG)) ? { potWeightG: Number(b.potWeightG) } : {}),
      ...(Number.isFinite(Number(b.waterAbsorptionPct))
        ? { waterAbsorptionPct: Number(b.waterAbsorptionPct) }
        : {}),
      ...(Number.isFinite(Number(b.potStrengthN))
        ? { potStrengthN: Number(b.potStrengthN) }
        : {}),
      ...(Number.isInteger(Number(b.degradationDays))
        ? { degradationDays: Number(b.degradationDays) }
        : {}),
      ...(Number.isFinite(Number(b.soilMoisturePct))
        ? { soilMoisturePct: Number(b.soilMoisturePct) }
        : {}),
      ...(Number.isFinite(Number(b.germinationRatePct))
        ? { germinationRatePct: Number(b.germinationRatePct) }
        : {}),
      ...(Number.isFinite(Number(b.seedlingGrowthRateMmDay))
        ? { seedlingGrowthRateMmDay: Number(b.seedlingGrowthRateMmDay) }
        : {}),
      ...(typeof b.overallGrade === 'string' ? { overallGrade: b.overallGrade } : {}),
      ...(typeof b.testedBy === 'string' ? { testedBy: b.testedBy } : {}),
      ...(typeof b.notes === 'string' ? { notes: b.notes } : {}),
    });
    if (!updated) return res.status(404).json({ error: 'Quality test not found.' });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update quality test' });
  }
});

app.delete('/api/quality-tests/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid test ID.' });
    }
    const deleted = await deleteQualityTest(id);
    if (!deleted) return res.status(404).json({ error: 'Quality test not found.' });
    res.json({ deleted });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete quality test' });
  }
});

// Module 5: Cost Analysis
app.get('/api/costs', requireAuth, async (_req, res) => {
  try {
    const rows = await listProductionCosts();
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load production costs' });
  }
});

app.post('/api/costs', requireAuth, async (req, res) => {
  try {
    const b = req.body || {};
    const batchId = Number(b.batchId);
    if (!Number.isInteger(batchId) || !b.costDate) {
      return res.status(400).json({ error: 'Batch and cost date are required.' });
    }
    const saved = await createOrUpdateProductionCost({
      id: b.id ? Number(b.id) : undefined,
      batchId,
      rawMaterialCost: Number(b.rawMaterialCost) || 0,
      labourCost: Number(b.labourCost) || 0,
      energyOverheadCost: Number(b.energyOverheadCost) || 0,
      mouldingMaintenanceCost: Number(b.mouldingMaintenanceCost) || 0,
      costDate: String(b.costDate),
      notes: String(b.notes || ''),
    });
    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to save cost analysis' });
  }
});

app.delete('/api/costs/:id', requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid cost record ID.' });
    }
    const deleted = await deleteProductionCost(id);
    if (!deleted) return res.status(404).json({ error: 'Cost record not found.' });
    res.json({ deleted });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete cost record' });
  }
});

// Reports API
app.get('/api/reports/summary', requireAuth, async (_req, res) => {
  try {
    const [materialsList, batchesList, seedlingsList, testsList, costsList, settings] =
      await Promise.all([
        listMaterials(),
        listBatches(),
        listSeedlings(),
        listQualityTests(),
        listProductionCosts(),
        getSettings(),
      ]);

    res.json({
      generatedAt: new Date().toISOString(),
      settings,
      materials: materialsList,
      batches: batchesList,
      seedlings: seedlingsList,
      qualityTests: testsList,
      productionCosts: costsList,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to generate engineering report' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BioPot Lab server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
