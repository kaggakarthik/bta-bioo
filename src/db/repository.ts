import { asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appSettings,
  batchMaterials,
  fabricationBatches,
  fabricationSteps,
  growthRecords,
  materials,
  productionCosts,
  qualityTests,
  seedlings,
  users,
} from './schema.ts';

export const STANDARD_FABRICATION_STEPS = [
  'Collection of waste paper and natural fibres',
  'Preparation of paper pulp',
  'Mixing of natural fibres and pulp',
  'Moulding into seedling pot shapes',
  'Pressing and removal of excess water',
  'Drying and finishing',
  'Quality testing and final production',
];

function wrapDbError(action: string, error: unknown): Error {
  console.error(`Database error during ${action}:`, error);
  return new Error(`Unable to ${action}. Please check your inputs and try again.`, {
    cause: error,
  });
}

// ==========================================
// SETTINGS & PROFILE
// ==========================================
export async function getSettings() {
  try {
    const rows = await db.select().from(appSettings).limit(1);
    if (rows.length > 0) return rows[0];
    const [created] = await db.insert(appSettings).values({}).returning();
    return created;
  } catch (error) {
    throw wrapDbError('load project settings', error);
  }
}

export async function updateSettings(payload: Partial<typeof appSettings.$inferInsert>) {
  try {
    const current = await getSettings();
    const [updated] = await db
      .update(appSettings)
      .set({
        ...payload,
        updatedAt: new Date(),
      })
      .where(eq(appSettings.id, current.id))
      .returning();
    return updated;
  } catch (error) {
    throw wrapDbError('update project settings', error);
  }
}

export async function getUserById(id: number) {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || null;
  } catch (error) {
    throw wrapDbError('load user profile', error);
  }
}

export async function updateUserProfile(
  id: number,
  data: { name?: string; role?: string; department?: string },
) {
  try {
    const [updated] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();
    return updated;
  } catch (error) {
    throw wrapDbError('update user profile', error);
  }
}

// ==========================================
// MODULE 1: RAW MATERIALS
// ==========================================
export async function listMaterials() {
  try {
    const rows = await db.select().from(materials).orderBy(asc(materials.id));
    const usages = await db.select().from(batchMaterials);
    const usageMap = new Map<number, number>();
    for (const u of usages) {
      usageMap.set(u.materialId, (usageMap.get(u.materialId) || 0) + Number(u.quantityUsed || 0));
    }
    return rows.map((m) => ({
      ...m,
      consumedQuantity: Number((usageMap.get(m.id) || 0).toFixed(2)),
      stockValue: Number((m.quantity * m.unitCost).toFixed(2)),
    }));
  } catch (error) {
    throw wrapDbError('load raw materials', error);
  }
}

export async function createMaterial(data: {
  name: string;
  category: string;
  quantity: number;
  unit: string;
  unitCost: number;
  reorderLevel: number;
  supplier: string;
  notes: string;
}) {
  try {
    const [created] = await db
      .insert(materials)
      .values({
        ...data,
        updatedAt: new Date(),
      })
      .returning();
    return created;
  } catch (error) {
    throw wrapDbError('create raw material', error);
  }
}

export async function updateMaterial(
  id: number,
  data: Partial<{
    name: string;
    category: string;
    quantity: number;
    unit: string;
    unitCost: number;
    reorderLevel: number;
    supplier: string;
    notes: string;
  }>,
) {
  try {
    const [updated] = await db
      .update(materials)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(materials.id, id))
      .returning();
    return updated || null;
  } catch (error) {
    throw wrapDbError('update raw material', error);
  }
}

export async function deleteMaterial(id: number) {
  try {
    const [deleted] = await db.delete(materials).where(eq(materials.id, id)).returning();
    return deleted || null;
  } catch (error) {
    throw wrapDbError('delete raw material (ensure it is not referenced by an existing batch)', error);
  }
}

// ==========================================
// MODULE 2: FABRICATION BATCHES & STEPS
// ==========================================
export async function listBatches() {
  try {
    const batches = await db
      .select()
      .from(fabricationBatches)
      .orderBy(desc(fabricationBatches.fabricationDate), desc(fabricationBatches.id));
    const allMaterials = await db.select().from(materials);
    const allBatchMats = await db.select().from(batchMaterials);
    const allSteps = await db
      .select()
      .from(fabricationSteps)
      .orderBy(asc(fabricationSteps.stepNumber));
    const allTests = await db.select().from(qualityTests);
    const allCosts = await db.select().from(productionCosts);

    const matMap = new Map(allMaterials.map((m) => [m.id, m]));

    return batches.map((batch) => {
      const bMats = allBatchMats
        .filter((bm) => bm.batchId === batch.id)
        .map((bm) => ({
          ...bm,
          materialName: matMap.get(bm.materialId)?.name || 'Material',
          category: matMap.get(bm.materialId)?.category || 'natural_fibre',
        }));
      const bSteps = allSteps.filter((st) => st.batchId === batch.id);
      const bTests = allTests.filter((qt) => qt.batchId === batch.id);
      const bCost = allCosts.find((pc) => pc.batchId === batch.id) || null;
      return {
        ...batch,
        materials: bMats,
        steps: bSteps,
        completedStepsCount: bSteps.filter((s) => s.status === 'completed').length,
        latestTest: bTests[0] || null,
        costSummary: bCost,
      };
    });
  } catch (error) {
    throw wrapDbError('load fabrication batches', error);
  }
}

export async function createBatch(
  input: {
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
    notes: string;
    materialsUsed: Array<{ materialId: number; quantityUsed: number }>;
    operatorName?: string;
  },
  userId?: number,
) {
  try {
    return await db.transaction(async (tx) => {
      const allMats = await tx.select().from(materials);
      const matMap = new Map(allMats.map((m) => [m.id, m]));

      let totalRawCost = 0;
      const verifiedItems: Array<{
        materialId: number;
        quantityUsed: number;
        unit: string;
        costAtUse: number;
        newStock: number;
      }> = [];

      for (const item of input.materialsUsed) {
        if (item.quantityUsed <= 0) continue;
        const mat = matMap.get(item.materialId);
        if (!mat) {
          throw new Error(`Material ID ${item.materialId} not found.`);
        }
        if (mat.quantity < item.quantityUsed) {
          throw new Error(
            `Insufficient stock for ${mat.name}: available ${mat.quantity} ${mat.unit}, requested ${item.quantityUsed} ${mat.unit}.`,
          );
        }
        const costAtUse = Number((item.quantityUsed * mat.unitCost).toFixed(2));
        totalRawCost += costAtUse;
        verifiedItems.push({
          materialId: mat.id,
          quantityUsed: item.quantityUsed,
          unit: mat.unit,
          costAtUse,
          newStock: Number((mat.quantity - item.quantityUsed).toFixed(3)),
        });
      }

      const [batch] = await tx
        .insert(fabricationBatches)
        .values({
          batchCode: input.batchCode,
          potName: input.potName,
          potShape: input.potShape,
          heightMm: input.heightMm,
          topDiameterMm: input.topDiameterMm,
          bottomDiameterMm: input.bottomDiameterMm,
          wallThicknessMm: input.wallThicknessMm,
          quantityProduced: input.quantityProduced,
          fabricationDate: input.fabricationDate,
          dryingMethod: input.dryingMethod,
          dryingHours: input.dryingHours,
          status: 'in_progress',
          notes: input.notes,
          createdByUserId: userId || null,
        })
        .returning();

      for (const item of verifiedItems) {
        await tx.insert(batchMaterials).values({
          batchId: batch.id,
          materialId: item.materialId,
          quantityUsed: item.quantityUsed,
          unit: item.unit,
          costAtUse: item.costAtUse,
        });
        await tx
          .update(materials)
          .set({ quantity: item.newStock, updatedAt: new Date() })
          .where(eq(materials.id, item.materialId));
      }

      const operator = input.operatorName || 'Lab Team';
      for (let i = 0; i < STANDARD_FABRICATION_STEPS.length; i++) {
        await tx.insert(fabricationSteps).values({
          batchId: batch.id,
          stepNumber: i + 1,
          stepName: STANDARD_FABRICATION_STEPS[i],
          status: i === 0 ? 'completed' : i === 1 ? 'in_progress' : 'pending',
          operatorName: operator,
          durationMinutes: i === 5 ? Math.round(input.dryingHours * 60) : 35,
          notes: i === 0 ? 'Raw materials weighed and allocated from inventory' : '',
          completedAt: i === 0 ? input.fabricationDate : '',
        });
      }

      const defaultLabour = 120;
      const defaultEnergy = 35;
      const defaultMould = 18;
      const totalCost = Number((totalRawCost + defaultLabour + defaultEnergy + defaultMould).toFixed(2));
      const perPot = Number((totalCost / Math.max(1, input.quantityProduced)).toFixed(2));

      await tx.insert(productionCosts).values({
        batchId: batch.id,
        rawMaterialCost: Number(totalRawCost.toFixed(2)),
        labourCost: defaultLabour,
        energyOverheadCost: defaultEnergy,
        mouldingMaintenanceCost: defaultMould,
        totalProductionCost: totalCost,
        costPerPot: perPot,
        costDate: input.fabricationDate,
        notes: 'Initial cost estimate generated on batch creation',
      });

      return batch;
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Insufficient stock')) {
      throw error;
    }
    throw wrapDbError('create fabrication batch', error);
  }
}

export async function updateBatch(
  id: number,
  data: Partial<{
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
    status: string;
    notes: string;
  }>,
) {
  try {
    const [updated] = await db
      .update(fabricationBatches)
      .set(data)
      .where(eq(fabricationBatches.id, id))
      .returning();
    return updated || null;
  } catch (error) {
    throw wrapDbError('update fabrication batch', error);
  }
}

export async function deleteBatch(id: number) {
  try {
    const [deleted] = await db
      .delete(fabricationBatches)
      .where(eq(fabricationBatches.id, id))
      .returning();
    return deleted || null;
  } catch (error) {
    throw wrapDbError('delete fabrication batch', error);
  }
}

export async function updateFabricationStep(
  stepId: number,
  data: { status?: string; operatorName?: string; durationMinutes?: number; notes?: string; completedAt?: string },
) {
  try {
    const [updated] = await db
      .update(fabricationSteps)
      .set({
        ...data,
        ...(data.status === 'completed' && !data.completedAt
          ? { completedAt: new Date().toISOString().slice(0, 10) }
          : {}),
      })
      .where(eq(fabricationSteps.id, stepId))
      .returning();

    if (!updated) return null;

    const batchSteps = await db
      .select()
      .from(fabricationSteps)
      .where(eq(fabricationSteps.batchId, updated.batchId));
    const [batch] = await db
      .select()
      .from(fabricationBatches)
      .where(eq(fabricationBatches.id, updated.batchId));

    if (batch && batch.status !== 'tested') {
      const allCompleted = batchSteps.every((s) => s.status === 'completed');
      const anyActive = batchSteps.some((s) => s.status === 'completed' || s.status === 'in_progress');
      const nextStatus = allCompleted ? 'completed' : anyActive ? 'in_progress' : 'planned';
      await db
        .update(fabricationBatches)
        .set({ status: nextStatus })
        .where(eq(fabricationBatches.id, batch.id));
    }

    return updated;
  } catch (error) {
    throw wrapDbError('update fabrication step', error);
  }
}

// ==========================================
// MODULE 3: SEEDLINGS & GROWTH RECORDS
// ==========================================
export async function listSeedlings() {
  try {
    const rows = await db
      .select()
      .from(seedlings)
      .orderBy(desc(seedlings.plantingDate), desc(seedlings.id));
    const records = await db
      .select()
      .from(growthRecords)
      .orderBy(asc(growthRecords.daysAfterPlanting), asc(growthRecords.recordDate));
    const batches = await db.select().from(fabricationBatches);
    const batchMap = new Map(batches.map((b) => [b.id, b]));

    return rows.map((s) => {
      const sRecords = records.filter((r) => r.seedlingId === s.id);
      const latest = sRecords[sRecords.length - 1] || null;
      return {
        ...s,
        batchCode: s.batchId ? batchMap.get(s.batchId)?.batchCode || null : null,
        batchPotName: s.batchId ? batchMap.get(s.batchId)?.potName || null : null,
        growthRecords: sRecords,
        latestHeightCm: latest?.heightCm || 0,
        latestLeafCount: latest?.leafCount || 0,
        latestStage: latest?.growthStage || 'Planted',
      };
    });
  } catch (error) {
    throw wrapDbError('load seedlings', error);
  }
}

export async function createSeedling(data: {
  seedlingCode: string;
  seedlingName: string;
  plantType: string;
  batchId: number | null;
  potMaterialLabel: string;
  plantingDate: string;
  wateringFrequency: string;
  sunlightExposure: string;
  status: string;
  notes: string;
}) {
  try {
    const [created] = await db.insert(seedlings).values(data).returning();
    return created;
  } catch (error) {
    throw wrapDbError('create seedling record', error);
  }
}

export async function updateSeedling(
  id: number,
  data: Partial<{
    seedlingName: string;
    plantType: string;
    batchId: number | null;
    potMaterialLabel: string;
    plantingDate: string;
    wateringFrequency: string;
    sunlightExposure: string;
    status: string;
    notes: string;
  }>,
) {
  try {
    const [updated] = await db
      .update(seedlings)
      .set(data)
      .where(eq(seedlings.id, id))
      .returning();
    return updated || null;
  } catch (error) {
    throw wrapDbError('update seedling record', error);
  }
}

export async function deleteSeedling(id: number) {
  try {
    const [deleted] = await db.delete(seedlings).where(eq(seedlings.id, id)).returning();
    return deleted || null;
  } catch (error) {
    throw wrapDbError('delete seedling record', error);
  }
}

export async function createGrowthRecord(data: {
  seedlingId: number;
  recordDate: string;
  daysAfterPlanting?: number;
  heightCm: number;
  leafCount: number;
  wateringAmountMl: number;
  growthStage: string;
  healthCondition: string;
  notes: string;
}) {
  try {
    const [seedling] = await db
      .select()
      .from(seedlings)
      .where(eq(seedlings.id, data.seedlingId));
    if (!seedling) {
      throw new Error('Seedling not found.');
    }

    let daysAfter = data.daysAfterPlanting;
    if (!daysAfter || daysAfter < 1) {
      const pDate = new Date(seedling.plantingDate);
      const rDate = new Date(data.recordDate);
      const diff = Math.round((rDate.getTime() - pDate.getTime()) / (1000 * 60 * 60 * 24));
      daysAfter = Math.max(1, diff);
    }

    const [created] = await db
      .insert(growthRecords)
      .values({
        ...data,
        daysAfterPlanting: daysAfter,
      })
      .returning();

    return created;
  } catch (error) {
    throw wrapDbError('create growth record', error);
  }
}

export async function deleteGrowthRecord(id: number) {
  try {
    const [deleted] = await db.delete(growthRecords).where(eq(growthRecords.id, id)).returning();
    return deleted || null;
  } catch (error) {
    throw wrapDbError('delete growth record', error);
  }
}

// ==========================================
// MODULE 4: QUALITY TESTS
// ==========================================
export async function listQualityTests() {
  try {
    const tests = await db
      .select()
      .from(qualityTests)
      .orderBy(desc(qualityTests.testDate), desc(qualityTests.id));
    const batches = await db.select().from(fabricationBatches);
    const batchMap = new Map(batches.map((b) => [b.id, b]));
    return tests.map((t) => ({
      ...t,
      batchCode: batchMap.get(t.batchId)?.batchCode || `BATCH-${t.batchId}`,
      potName: batchMap.get(t.batchId)?.potName || 'Unknown Pot',
    }));
  } catch (error) {
    throw wrapDbError('load quality tests', error);
  }
}

export async function createQualityTest(data: {
  batchId: number;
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
}) {
  try {
    const [created] = await db.insert(qualityTests).values(data).returning();
    await db
      .update(fabricationBatches)
      .set({ status: 'tested' })
      .where(eq(fabricationBatches.id, data.batchId));
    return created;
  } catch (error) {
    throw wrapDbError('create quality test', error);
  }
}

export async function updateQualityTest(
  id: number,
  data: Partial<{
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
  }>,
) {
  try {
    const [updated] = await db
      .update(qualityTests)
      .set(data)
      .where(eq(qualityTests.id, id))
      .returning();
    return updated || null;
  } catch (error) {
    throw wrapDbError('update quality test', error);
  }
}

export async function deleteQualityTest(id: number) {
  try {
    const [deleted] = await db.delete(qualityTests).where(eq(qualityTests.id, id)).returning();
    return deleted || null;
  } catch (error) {
    throw wrapDbError('delete quality test', error);
  }
}

// ==========================================
// MODULE 5: PRODUCTION COSTS
// ==========================================
export async function listProductionCosts() {
  try {
    const costs = await db
      .select()
      .from(productionCosts)
      .orderBy(desc(productionCosts.costDate), desc(productionCosts.id));
    const batches = await db.select().from(fabricationBatches);
    const batchMap = new Map(batches.map((b) => [b.id, b]));
    return costs.map((c) => {
      const b = batchMap.get(c.batchId);
      return {
        ...c,
        batchCode: b?.batchCode || `BATCH-${c.batchId}`,
        potName: b?.potName || 'Unknown Pot',
        quantityProduced: b?.quantityProduced || 1,
      };
    });
  } catch (error) {
    throw wrapDbError('load production costs', error);
  }
}

export async function createOrUpdateProductionCost(data: {
  id?: number;
  batchId: number;
  rawMaterialCost: number;
  labourCost: number;
  energyOverheadCost: number;
  mouldingMaintenanceCost: number;
  costDate: string;
  notes: string;
}) {
  try {
    const [batch] = await db
      .select()
      .from(fabricationBatches)
      .where(eq(fabricationBatches.id, data.batchId));
    if (!batch) {
      throw new Error('Selected batch does not exist.');
    }
    const totalProductionCost = Number(
      (
        data.rawMaterialCost +
        data.labourCost +
        data.energyOverheadCost +
        data.mouldingMaintenanceCost
      ).toFixed(2),
    );
    const costPerPot = Number(
      (totalProductionCost / Math.max(1, batch.quantityProduced)).toFixed(2),
    );

    if (data.id) {
      const [updated] = await db
        .update(productionCosts)
        .set({
          batchId: data.batchId,
          rawMaterialCost: data.rawMaterialCost,
          labourCost: data.labourCost,
          energyOverheadCost: data.energyOverheadCost,
          mouldingMaintenanceCost: data.mouldingMaintenanceCost,
          totalProductionCost,
          costPerPot,
          costDate: data.costDate,
          notes: data.notes,
        })
        .where(eq(productionCosts.id, data.id))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(productionCosts)
      .values({
        batchId: data.batchId,
        rawMaterialCost: data.rawMaterialCost,
        labourCost: data.labourCost,
        energyOverheadCost: data.energyOverheadCost,
        mouldingMaintenanceCost: data.mouldingMaintenanceCost,
        totalProductionCost,
        costPerPot,
        costDate: data.costDate,
        notes: data.notes,
      })
      .returning();
    return created;
  } catch (error) {
    throw wrapDbError('save production cost record', error);
  }
}

export async function deleteProductionCost(id: number) {
  try {
    const [deleted] = await db
      .delete(productionCosts)
      .where(eq(productionCosts.id, id))
      .returning();
    return deleted || null;
  } catch (error) {
    throw wrapDbError('delete production cost record', error);
  }
}

// ==========================================
// DASHBOARD & REPORTS AGGREGATION
// ==========================================
export async function getDashboardSummary() {
  try {
    const [mats, batches, sds, tests, costs, settings] = await Promise.all([
      listMaterials(),
      listBatches(),
      listSeedlings(),
      listQualityTests(),
      listProductionCosts(),
      getSettings(),
    ]);

    const totalPotsFabricated = batches.reduce((acc, b) => acc + b.quantityProduced, 0);
    const totalSolidMaterialsKg = mats
      .filter((m) => m.unit === 'kg')
      .reduce((acc, m) => acc + m.quantity, 0);
    const totalInventoryValue = mats.reduce((acc, m) => acc + m.stockValue, 0);
    const lowStockMaterials = mats.filter((m) => m.quantity <= m.reorderLevel);

    const avgPotCost =
      costs.length > 0
        ? costs.reduce((acc, c) => acc + c.costPerPot, 0) / costs.length
        : 0;
    const avgGerminationRate =
      tests.length > 0
        ? tests.reduce((acc, t) => acc + t.germinationRatePct, 0) / tests.length
        : 0;
    const avgStrengthN =
      tests.length > 0
        ? tests.reduce((acc, t) => acc + t.potStrengthN, 0) / tests.length
        : 0;

    // Material consumption aggregated across batches
    const materialConsumption = mats.map((m) => ({
      name: m.name,
      category: m.category,
      unit: m.unit,
      consumed: m.consumedQuantity,
      available: m.quantity,
    }));

    return {
      kpis: {
        totalPotsFabricated,
        totalRawMaterialsCount: mats.length,
        totalSolidMaterialsKg: Number(totalSolidMaterialsKg.toFixed(1)),
        totalInventoryValue: Number(totalInventoryValue.toFixed(2)),
        lowStockCount: lowStockMaterials.length,
        totalSeedlingsMonitored: sds.length,
        totalBatchesCount: batches.length,
        avgPotCost: Number(avgPotCost.toFixed(2)),
        avgGerminationRate: Number(avgGerminationRate.toFixed(1)),
        avgStrengthN: Number(avgStrengthN.toFixed(1)),
      },
      settings,
      latestBatches: batches.slice(0, 5),
      materialConsumption,
      qualityComparison: tests,
      seedlingGrowthOverview: sds.map((s) => ({
        id: s.id,
        seedlingCode: s.seedlingCode,
        seedlingName: s.seedlingName,
        plantType: s.plantType,
        batchCode: s.batchCode,
        potMaterialLabel: s.potMaterialLabel,
        status: s.status,
        growthRecords: s.growthRecords,
      })),
      costComparison: costs,
    };
  } catch (error) {
    throw wrapDbError('compute dashboard summary', error);
  }
}
