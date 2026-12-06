import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. users
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default('Researcher'),
  role: text('role').notNull().default('researcher'),
  department: text('department').notNull().default('Environmental & Agricultural Engineering'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. materials
export const materials = pgTable('materials', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(), // 'waste_paper' | 'natural_fibre' | 'binder' | 'water_additive'
  quantity: doublePrecision('quantity').notNull().default(0),
  unit: text('unit').notNull().default('kg'), // 'kg' | 'g' | 'L' | 'mL'
  unitCost: doublePrecision('unit_cost').notNull().default(0),
  reorderLevel: doublePrecision('reorder_level').notNull().default(5),
  supplier: text('supplier').notNull().default('Local Agro-Recycle Source'),
  notes: text('notes').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. fabrication_batches
export const fabricationBatches = pgTable('fabrication_batches', {
  id: serial('id').primaryKey(),
  batchCode: text('batch_code').notNull().unique(),
  potName: text('pot_name').notNull(),
  potShape: text('pot_shape').notNull().default('Truncated Cone'),
  heightMm: doublePrecision('height_mm').notNull().default(85),
  topDiameterMm: doublePrecision('top_diameter_mm').notNull().default(80),
  bottomDiameterMm: doublePrecision('bottom_diameter_mm').notNull().default(55),
  wallThicknessMm: doublePrecision('wall_thickness_mm').notNull().default(3.5),
  quantityProduced: integer('quantity_produced').notNull().default(20),
  fabricationDate: text('fabrication_date').notNull(),
  dryingMethod: text('drying_method').notNull().default('Solar + Hot Air Oven (60°C)'),
  dryingHours: doublePrecision('drying_hours').notNull().default(18),
  status: text('status').notNull().default('in_progress'), // 'planned' | 'in_progress' | 'completed' | 'tested'
  notes: text('notes').notNull().default(''),
  createdByUserId: integer('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. batch_materials
export const batchMaterials = pgTable('batch_materials', {
  id: serial('id').primaryKey(),
  batchId: integer('batch_id')
    .references(() => fabricationBatches.id, { onDelete: 'cascade' })
    .notNull(),
  materialId: integer('material_id')
    .references(() => materials.id, { onDelete: 'restrict' })
    .notNull(),
  quantityUsed: doublePrecision('quantity_used').notNull(),
  unit: text('unit').notNull(),
  costAtUse: doublePrecision('cost_at_use').notNull().default(0),
});

// 5. fabrication_steps
export const fabricationSteps = pgTable('fabrication_steps', {
  id: serial('id').primaryKey(),
  batchId: integer('batch_id')
    .references(() => fabricationBatches.id, { onDelete: 'cascade' })
    .notNull(),
  stepNumber: integer('step_number').notNull(),
  stepName: text('step_name').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'in_progress' | 'completed'
  operatorName: text('operator_name').notNull().default('Lab Team'),
  durationMinutes: integer('duration_minutes').notNull().default(30),
  notes: text('notes').notNull().default(''),
  completedAt: text('completed_at').notNull().default(''),
});

// 6. seedlings
export const seedlings = pgTable('seedlings', {
  id: serial('id').primaryKey(),
  seedlingCode: text('seedling_code').notNull().unique(),
  seedlingName: text('seedling_name').notNull(),
  plantType: text('plant_type').notNull(),
  batchId: integer('batch_id').references(() => fabricationBatches.id, { onDelete: 'set null' }),
  potMaterialLabel: text('pot_material_label').notNull(),
  plantingDate: text('planting_date').notNull(),
  wateringFrequency: text('watering_frequency').notNull().default('Twice daily (morning & evening)'),
  sunlightExposure: text('sunlight_exposure').notNull().default('6 hrs partial greenhouse sun'),
  status: text('status').notNull().default('vegetative'), // 'germinating' | 'vegetative' | 'transplanted' | 'completed'
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. growth_records
export const growthRecords = pgTable('growth_records', {
  id: serial('id').primaryKey(),
  seedlingId: integer('seedling_id')
    .references(() => seedlings.id, { onDelete: 'cascade' })
    .notNull(),
  recordDate: text('record_date').notNull(),
  daysAfterPlanting: integer('days_after_planting').notNull().default(1),
  heightCm: doublePrecision('height_cm').notNull(),
  leafCount: integer('leaf_count').notNull().default(2),
  wateringAmountMl: doublePrecision('watering_amount_ml').notNull().default(45),
  growthStage: text('growth_stage').notNull().default('Vegetative'),
  healthCondition: text('health_condition').notNull().default('Healthy'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. quality_tests
export const qualityTests = pgTable('quality_tests', {
  id: serial('id').primaryKey(),
  batchId: integer('batch_id')
    .references(() => fabricationBatches.id, { onDelete: 'cascade' })
    .notNull(),
  testDate: text('test_date').notNull(),
  potWeightG: doublePrecision('pot_weight_g').notNull(),
  waterAbsorptionPct: doublePrecision('water_absorption_pct').notNull(),
  potStrengthN: doublePrecision('pot_strength_n').notNull(),
  degradationDays: integer('degradation_days').notNull(),
  soilMoisturePct: doublePrecision('soil_moisture_pct').notNull(),
  germinationRatePct: doublePrecision('germination_rate_pct').notNull(),
  seedlingGrowthRateMmDay: doublePrecision('seedling_growth_rate_mm_day').notNull(),
  overallGrade: text('overall_grade').notNull().default('Grade A'),
  testedBy: text('tested_by').notNull().default('QA Lab'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. production_costs
export const productionCosts = pgTable('production_costs', {
  id: serial('id').primaryKey(),
  batchId: integer('batch_id')
    .references(() => fabricationBatches.id, { onDelete: 'cascade' })
    .notNull(),
  rawMaterialCost: doublePrecision('raw_material_cost').notNull().default(0),
  labourCost: doublePrecision('labour_cost').notNull().default(0),
  energyOverheadCost: doublePrecision('energy_overhead_cost').notNull().default(0),
  mouldingMaintenanceCost: doublePrecision('moulding_maintenance_cost').notNull().default(0),
  totalProductionCost: doublePrecision('total_production_cost').notNull().default(0),
  costPerPot: doublePrecision('cost_per_pot').notNull().default(0),
  costDate: text('cost_date').notNull(),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. app_settings (project & benchmark configuration)
export const appSettings = pgTable('app_settings', {
  id: serial('id').primaryKey(),
  projectTitle: text('project_title')
    .notNull()
    .default('Design and Fabrication of a Biodegradable Seedling Pot Using Natural Fibres and Waste Paper'),
  institution: text('institution').notNull().default('Department of Mechanical & Agricultural Engineering'),
  department: text('department').notNull().default('Sustainable Materials & Composites Lab'),
  leadResearcher: text('lead_researcher').notNull().default('Final Year Engineering Project Team'),
  currencySymbol: text('currency_symbol').notNull().default('₹'),
  defaultHeightMm: doublePrecision('default_height_mm').notNull().default(85),
  defaultTopDiameterMm: doublePrecision('default_top_diameter_mm').notNull().default(80),
  defaultBottomDiameterMm: doublePrecision('default_bottom_diameter_mm').notNull().default(55),
  defaultWallThicknessMm: doublePrecision('default_wall_thickness_mm').notNull().default(3.5),
  targetGerminationPct: doublePrecision('target_germination_pct').notNull().default(85),
  targetStrengthN: doublePrecision('target_strength_n').notNull().default(140),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  batches: many(fabricationBatches),
}));

export const fabricationBatchesRelations = relations(fabricationBatches, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [fabricationBatches.createdByUserId],
    references: [users.id],
  }),
  batchMaterials: many(batchMaterials),
  steps: many(fabricationSteps),
  seedlings: many(seedlings),
  qualityTests: many(qualityTests),
  productionCosts: many(productionCosts),
}));

export const batchMaterialsRelations = relations(batchMaterials, ({ one }) => ({
  batch: one(fabricationBatches, {
    fields: [batchMaterials.batchId],
    references: [fabricationBatches.id],
  }),
  material: one(materials, {
    fields: [batchMaterials.materialId],
    references: [materials.id],
  }),
}));

export const fabricationStepsRelations = relations(fabricationSteps, ({ one }) => ({
  batch: one(fabricationBatches, {
    fields: [fabricationSteps.batchId],
    references: [fabricationBatches.id],
  }),
}));

export const seedlingsRelations = relations(seedlings, ({ one, many }) => ({
  batch: one(fabricationBatches, {
    fields: [seedlings.batchId],
    references: [fabricationBatches.id],
  }),
  growthRecords: many(growthRecords),
}));

export const growthRecordsRelations = relations(growthRecords, ({ one }) => ({
  seedling: one(seedlings, {
    fields: [growthRecords.seedlingId],
    references: [seedlings.id],
  }),
}));

export const qualityTestsRelations = relations(qualityTests, ({ one }) => ({
  batch: one(fabricationBatches, {
    fields: [qualityTests.batchId],
    references: [fabricationBatches.id],
  }),
}));

export const productionCostsRelations = relations(productionCosts, ({ one }) => ({
  batch: one(fabricationBatches, {
    fields: [productionCosts.batchId],
    references: [fabricationBatches.id],
  }),
}));
