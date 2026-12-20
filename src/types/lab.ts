export type IngredientRole = 'activo' | 'excipiente' | 'estabilizante' | 'recubrimiento';

export type DosageForm =
  | 'Cápsula'
  | 'Comprimido'
  | 'Jarabe'
  | 'Gel Tópico'
  | 'Inyectable IV'
  | 'Gotas Orales';

export type TherapeuticCategory =
  | 'Analgésico'
  | 'Antiinflamatorio'
  | 'Antibiótico'
  | 'Antihistamínico'
  | 'Gastroprotector'
  | 'Vitamínico'
  | 'Cardioprotector'
  | 'Neuroprotector';

export type ReleaseProfile = 'Inmediata' | 'Prolongada' | 'Entérica';

export type FormulaStatus = 'Aprobada' | 'En Revisión' | 'Borrador' | 'Alerta Química';

export interface Ingredient {
  id: string;
  name: string;
  role: IngredientRole;
  chemicalFormula: string;
  casNumber: string;
  molarWeight: number; // g/mol
  purity: number; // % USP/EP
  optimalPhMin: number;
  optimalPhMax: number;
  solubilityMgMl: number; // mg/mL in water at 25°C
  maxSafeDoseMg: number;
  typicalDoseMg: number;
  stockGrams: number;
  minStockGrams: number;
  costPerGram: number; // USD
  storageTemp: string;
  lotNumber: string;
  colorHex: string;
  summary: string;
  acidSensitive?: boolean;
  heatSensitive?: boolean;
  baseEffect?: 'analgesia' | 'antiinflamatorio' | 'antihistaminico' | 'antibiotico' | 'gastro' | 'vitamina' | 'relajante' | 'soporte' | 'lubricante' | 'solvente' | 'acidificante' | 'gelificante';
}

export interface FormulaIngredient {
  ingredientId: string;
  amountMg: number;
}

export interface ProcessParams {
  temperatureC: number;
  agitationMinutes: number;
  targetPh: number;
  rpm: number;
}

export interface MedicineFormula {
  id: string;
  code: string;
  name: string;
  category: TherapeuticCategory;
  dosageForm: DosageForm;
  releaseProfile: ReleaseProfile;
  description: string;
  ingredients: FormulaIngredient[];
  process: ProcessParams;
  createdAt: string;
  updatedAt: string;
  author: string;
  status: FormulaStatus;
  batchesCount: number;
  targetIndication: string;
}

export interface ChemicalInteraction {
  severity: 'positiva' | 'advertencia' | 'critica';
  title: string;
  detail: string;
  involvedNames: string[];
}

export interface PKPoint {
  hour: number;
  label: string;
  plasmaConcentration: number; // mg/L
  bioavailability: number; // % cumulative or normalized 0-100
}

export interface DissolutionPoint {
  minute: number;
  percentDissolved: number;
  referenceTarget: number;
}

export interface FormulaMetrics {
  totalMassMg: number;
  activeMassMg: number;
  excipientRatio: number; // 0-100
  purityScore: number; // 0-100
  thermalStability: number; // 0-100
  bioavailabilityScore: number; // 0-100
  safetyIndex: number; // 0-100
  viabilityScore: number; // 0-100
  solubilityMgMl: number;
  shelfLifeMonths: number;
  estimatedUnitCostUsd: number;
  molecularFormulaSummary: string;
  estimatedMolarWeight: number;
  interactions: ChemicalInteraction[];
  pkCurve: PKPoint[];
  derivedStatus: FormulaStatus;
  liquidColorHex: string;
  cMaxMgL: number;
  tMaxHours: number;
}

export interface SynthesisBatch {
  id: string;
  batchCode: string;
  formulaId: string;
  formulaName: string;
  formulaCode: string;
  units: number;
  purityAchieved: number;
  yieldPercent: number;
  finalPh: number;
  peakTempC: number;
  status: 'Conforme' | 'Observación' | 'Retenido';
  date: string;
  operator: string;
  notes: string;
}

export interface ClinicalTrialReport {
  id: string;
  reportCode: string;
  formulaId: string;
  formulaName: string;
  mediumPh: number;
  mediumLabel: string;
  temperatureC: number;
  dissolutionAt30m: number;
  dissolutionAt60m: number;
  tolerabilityScore: number;
  outcome: 'Cumple Especificación' | 'Revisión Requerida' | 'No Conforme';
  date: string;
  curve: DissolutionPoint[];
  summary: string;
}

export type LabView =
  | 'panel'
  | 'formulador'
  | 'sintesis'
  | 'biblioteca'
  | 'reactivos'
  | 'ensayos'
  | 'estabilidad';
