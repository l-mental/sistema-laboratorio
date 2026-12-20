import React, { useMemo, useState } from 'react';
import {
  Save,
  Copy,
  Plus,
  Trash2,
  Atom,
  AlertTriangle,
  CheckCircle2,
  Info,
  Search,
  RotateCcw,
} from 'lucide-react';
import {
  DosageForm,
  Ingredient,
  IngredientRole,
  MedicineFormula,
  ReleaseProfile,
  TherapeuticCategory,
} from '../types/lab';
import {
  CATEGORY_OPTIONS,
  DOSAGE_FORMS,
  RELEASE_PROFILES,
} from '../data/seedData';
import { evaluateFormula } from '../utils/pharmaEngine';
import { DualSplineChart } from '../components/Charts';
import { VesselVisualizer } from '../components/VesselVisualizer';

interface FormulatorViewProps {
  initialFormula: MedicineFormula;
  isNew: boolean;
  catalog: Ingredient[];
  onSave: (formula: MedicineFormula) => void;
  onClone: (formula: MedicineFormula) => void;
  onStartSynthesis: (formula: MedicineFormula) => void;
  onToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const FormulatorView: React.FC<FormulatorViewProps> = ({
  initialFormula,
  isNew,
  catalog,
  onSave,
  onClone,
  onStartSynthesis,
  onToast,
}) => {
  const [draft, setDraft] = useState<MedicineFormula>(initialFormula);
  const [roleFilter, setRoleFilter] = useState<'todos' | IngredientRole>('activo');
  const [ingredientSearch, setIngredientSearch] = useState('');

  const metrics = useMemo(
    () => evaluateFormula(draft, catalog),
    [draft, catalog]
  );

  const ingMap = useMemo(
    () => new Map(catalog.map((i) => [i.id, i])),
    [catalog]
  );

  const availableIngredients = useMemo(() => {
    const q = ingredientSearch.trim().toLowerCase();
    return catalog.filter((ing) => {
      if (roleFilter !== 'todos' && ing.role !== roleFilter) return false;
      if (q && !ing.name.toLowerCase().includes(q) && !ing.chemicalFormula.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [catalog, roleFilter, ingredientSearch]);

  const addIngredient = (ing: Ingredient) => {
    if (draft.ingredients.some((x) => x.ingredientId === ing.id)) {
      onToast(`${ing.name} ya forma parte de la mezcla.`, 'info');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      ingredients: [
        ...prev.ingredients,
        { ingredientId: ing.id, amountMg: ing.typicalDoseMg },
      ],
    }));
  };

  const updateIngredientAmount = (ingredientId: string, amountMg: number) => {
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((item) =>
        item.ingredientId === ingredientId
          ? { ...item, amountMg: Math.max(1, amountMg) }
          : item
      ),
    }));
  };

  const removeIngredient = (ingredientId: string) => {
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((item) => item.ingredientId !== ingredientId),
    }));
  };

  const handleSave = () => {
    if (!draft.name.trim()) {
      onToast('Ingresa un nombre para la fórmula antes de guardar.', 'warning');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    onSave({
      ...draft,
      name: draft.name.trim(),
      code: draft.code.trim().toUpperCase() || `FRM-${Math.floor(100 + Math.random() * 899)}`,
      status: metrics.derivedStatus,
      updatedAt: today,
    });
  };

  const handleReset = () => {
    setDraft(initialFormula);
    onToast('Cambios descartados.', 'info');
  };

  const roleLabels: Record<'todos' | IngredientRole, string> = {
    todos: 'Todos',
    activo: 'Activos (API)',
    excipiente: 'Excipientes',
    estabilizante: 'Estabilizantes',
    recubrimiento: 'Recubrimientos',
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f1f33]">
            {isNew ? 'Nueva Fórmula Magistral' : `Editando: ${draft.name}`}
          </h1>
          <p className="mt-1 text-sm text-[#6c7587]">
            Combina principios activos y excipientes, ajusta las condiciones de proceso y revisa la compatibilidad química en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#d6dfe8] bg-white px-3.5 text-sm font-medium text-[#6c7587] transition-colors hover:bg-[#f2f5f8] hover:text-[#0f1f33] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            Restablecer
          </button>
          {!isNew && (
            <button
              type="button"
              onClick={() => onClone({ ...draft, status: metrics.derivedStatus })}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#d6dfe8] bg-white px-3.5 text-sm font-medium text-[#0f1f33] transition-colors hover:bg-[#f2f5f8] whitespace-nowrap"
            >
              <Copy className="h-4 w-4" />
              Duplicar
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!draft.name.trim()) {
                onToast('Ingresa un nombre para la fórmula antes de sintetizar.', 'warning');
                return;
              }
              handleSave();
              onStartSynthesis({ ...draft, status: metrics.derivedStatus });
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#059669] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#047857] whitespace-nowrap"
          >
            <Atom className="h-4 w-4" />
            Sintetizar Lote
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0284c7] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0369a1] whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            Guardar Fórmula
          </button>
        </div>
      </div>

      {/* Main 2-Column Lab Workbench */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Identity, Active Formulation, Ingredient Picker, Process Params */}
        <div className="flex flex-col gap-6 xl:col-span-7">
          {/* Basic Identity */}
          <div className="lab-card p-6">
            <h2 className="mb-4 text-base font-bold text-[#0f1f33]">
              Identidad del Medicamento
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
                  Nombre de la fórmula
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Ej. Alivium Forte 500"
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
                  Código interno
                </label>
                <input
                  type="text"
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                  placeholder="FRM-101"
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 font-mono text-sm uppercase text-[#0f1f33] focus:border-[#0284c7] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
                  Categoría terapéutica
                </label>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({ ...draft, category: e.target.value as TherapeuticCategory })
                  }
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:bg-white focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
                  Forma farmacéutica
                </label>
                <select
                  value={draft.dosageForm}
                  onChange={(e) =>
                    setDraft({ ...draft, dosageForm: e.target.value as DosageForm })
                  }
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:bg-white focus:outline-none"
                >
                  {DOSAGE_FORMS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
                  Perfil de liberación
                </label>
                <select
                  value={draft.releaseProfile}
                  onChange={(e) =>
                    setDraft({ ...draft, releaseProfile: e.target.value as ReleaseProfile })
                  }
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:bg-white focus:outline-none"
                >
                  {RELEASE_PROFILES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
                Descripción e indicación terapéutica
              </label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Describe el objetivo terapéutico y la ventaja de esta composición..."
                className="w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 py-2 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Current Mixture Composition */}
          <div className="lab-card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0f1f33]">
                Composición Actual ({draft.ingredients.length})
              </h2>
              <div className="font-mono text-xs tabular-nums text-[#6c7587]">
                Total dosis: <strong className="text-[#0f1f33]">{metrics.totalMassMg.toFixed(0)} mg</strong>
                {' · '}Activos: <strong className="text-[#0284c7]">{metrics.activeMassMg.toFixed(0)} mg</strong>
              </div>
            </div>

            {draft.ingredients.length === 0 ? (
              <div className="rounded border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-8 text-center text-sm text-[#6c7587]">
                La mezcla está vacía. Selecciona principios activos y excipientes del catálogo inferior para iniciar tu fórmula.
              </div>
            ) : (
              <div className="divide-y divide-[#e2e8f0]">
                {draft.ingredients.map((entry) => {
                  const ing = ingMap.get(entry.ingredientId);
                  if (!ing) return null;
                  const exceeds = entry.amountMg > ing.maxSafeDoseMg;
                  const sliderMax = Math.max(ing.maxSafeDoseMg * 1.25, ing.typicalDoseMg * 2, 100);
                  const pctOfTotal = metrics.totalMassMg > 0 ? (entry.amountMg / metrics.totalMassMg) * 100 : 0;

                  return (
                    <div key={entry.ingredientId} className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: ing.colorHex }}
                            />
                            <span className="font-semibold text-[#0f1f33]">{ing.name}</span>
                            <span className="font-mono text-[11px] text-[#8a92a6]">
                              {ing.chemicalFormula}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#6c7587]">
                            {ing.role === 'activo' ? 'Principio activo' : ing.role} · {pctOfTotal.toFixed(1)}% de la masa · Máx. sug.: {ing.maxSafeDoseMg} mg
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <div className="flex items-center rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-2">
                            <input
                              type="number"
                              min={1}
                              max={2500}
                              value={entry.amountMg}
                              onChange={(e) =>
                                updateIngredientAmount(
                                  entry.ingredientId,
                                  Number(e.target.value) || 1
                                )
                              }
                              className={`w-16 bg-transparent py-1 text-right font-mono text-sm font-semibold tabular-nums focus:outline-none ${
                                exceeds ? 'text-[#dc2626]' : 'text-[#0f1f33]'
                              }`}
                            />
                            <span className="ml-1 font-mono text-xs text-[#8a92a6]">mg</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeIngredient(entry.ingredientId)}
                            aria-label={`Quitar ${ing.name}`}
                            className="rounded-lg p-1.5 text-[#8a92a6] transition-colors hover:bg-[#fef2f2] hover:text-[#dc2626]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={1}
                          max={Math.round(sliderMax)}
                          value={Math.min(Math.round(sliderMax), entry.amountMg)}
                          onChange={(e) =>
                            updateIngredientAmount(entry.ingredientId, Number(e.target.value))
                          }
                          className={`lab-slider ${ing.role !== 'activo' ? 'lab-slider-teal' : ''}`}
                        />
                        {exceeds && (
                          <span className="shrink-0 text-[11px] font-semibold text-[#dc2626]">
                            Sobre límite
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ingredient Catalog Picker */}
          <div className="lab-card p-6">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold text-[#0f1f33]">
                Agregar Reactivos del Catálogo
              </h2>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8a92a6]" />
                <input
                  type="text"
                  value={ingredientSearch}
                  onChange={(e) => setIngredientSearch(e.target.value)}
                  placeholder="Filtrar compuesto..."
                  className="h-9 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] pr-3 pl-8 text-xs text-[#0f1f33] focus:border-[#0284c7] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Interactive Role Segmented Filter */}
            <div className="mb-4 flex flex-wrap gap-1.5 rounded bg-[#f2f5f8] p-1">
              {(['activo', 'excipiente', 'estabilizante', 'recubrimiento', 'todos'] as const).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      roleFilter === r
                        ? 'bg-white text-[#0f1f33] shadow-sm'
                        : 'text-[#6c7587] hover:text-[#0f1f33]'
                    }`}
                  >
                    {roleLabels[r]}
                  </button>
                )
              )}
            </div>

            <div className="grid max-h-[310px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {availableIngredients.map((ing) => {
                const alreadyAdded = draft.ingredients.some((x) => x.ingredientId === ing.id);
                return (
                  <button
                    key={ing.id}
                    type="button"
                    onClick={() => addIngredient(ing)}
                    className={`flex items-start justify-between gap-2 rounded border p-3 text-left transition-colors ${
                      alreadyAdded
                        ? 'border-[#0284c7]/30 bg-[#e0f2fe]/60'
                        : 'border-[#e2e8f0] bg-white hover:border-[#0284c7]/50 hover:bg-[#f8faff]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#0f1f33]">
                        {ing.name}
                      </div>
                      <div className="mt-0.5 text-xs text-[#6c7587]">
                        <span className="font-mono text-[#0284c7]">{ing.chemicalFormula}</span>
                        {' · '}pH {ing.optimalPhMin}–{ing.optimalPhMax}
                      </div>
                    </div>
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        alreadyAdded
                          ? 'bg-[#0284c7] text-white'
                          : 'bg-[#f2f5f8] text-[#0284c7]'
                      }`}
                    >
                      {alreadyAdded ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Process Parameters */}
          <div className="lab-card p-6">
            <h2 className="mb-4 text-base font-bold text-[#0f1f33]">
              Condiciones de Proceso y Mezclado
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#6c7587]">Temperatura de mezcla</span>
                  <span className="font-mono font-bold tabular-nums text-[#0f1f33]">
                    {draft.process.temperatureC} °C
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={65}
                  value={draft.process.temperatureC}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      process: { ...draft.process, temperatureC: Number(e.target.value) },
                    })
                  }
                  className="lab-slider"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[#9aa2b1]">
                  <span>15 °C (frío)</span>
                  <span>65 °C (térmico)</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#6c7587]">pH objetivo de formulación</span>
                  <span className="font-mono font-bold tabular-nums text-[#059669]">
                    pH {draft.process.targetPh.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={2.5}
                  max={9.0}
                  step={0.1}
                  value={draft.process.targetPh}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      process: { ...draft.process, targetPh: Number(e.target.value) },
                    })
                  }
                  className="lab-slider lab-slider-teal"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[#9aa2b1]">
                  <span>Ácido (2.5)</span>
                  <span>Neutro (7.0)</span>
                  <span>Básico (9.0)</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#6c7587]">Tiempo de agitación</span>
                  <span className="font-mono font-bold tabular-nums text-[#0f1f33]">
                    {draft.process.agitationMinutes} min
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={90}
                  value={draft.process.agitationMinutes}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      process: { ...draft.process, agitationMinutes: Number(e.target.value) },
                    })
                  }
                  className="lab-slider"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#6c7587]">Velocidad de homogeneización</span>
                  <span className="font-mono font-bold tabular-nums text-[#059669]">
                    {draft.process.rpm} rpm
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={900}
                  step={10}
                  value={draft.process.rpm}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      process: { ...draft.process, rpm: Number(e.target.value) },
                    })
                  }
                  className="lab-slider lab-slider-teal"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Sticky Live Lab Readout, Vessel, Compatibility & PK Chart */}
        <div className="flex flex-col gap-6 xl:col-span-5">
          <div className="lab-card p-6 xl:sticky xl:top-[96px]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0f1f33]">
                  Simulador de Formulación
                </h2>
                <div className="text-xs text-[#8a92a6]">
                  {metrics.molecularFormulaSummary} · {metrics.estimatedMolarWeight} g/mol
                </div>
              </div>
              <span
                className={`text-xs font-semibold ${
                  metrics.derivedStatus === 'Aprobada'
                    ? 'text-[#15803d]'
                    : metrics.derivedStatus === 'Alerta Química'
                    ? 'text-[#dc2626]'
                    : 'text-[#b45309]'
                }`}
              >
                {metrics.derivedStatus}
              </span>
            </div>

            <VesselVisualizer
              dosageForm={draft.dosageForm}
              releaseProfile={draft.releaseProfile}
              liquidColorHex={metrics.liquidColorHex}
              totalMassMg={metrics.totalMassMg}
              targetPh={draft.process.targetPh}
              temperatureC={draft.process.temperatureC}
              rpm={draft.process.rpm}
              label={draft.dosageForm}
            />

            {/* 6 Live Scientific Metrics */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded bg-[#f7f9fb] p-3">
                <div className="text-[11px] font-medium text-[#8a92a6]">Viabilidad</div>
                <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0284c7]">
                  {metrics.viabilityScore.toFixed(1)}%
                </div>
              </div>
              <div className="rounded bg-[#f7f9fb] p-3">
                <div className="text-[11px] font-medium text-[#8a92a6]">Pureza est.</div>
                <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0f1f33]">
                  {metrics.purityScore.toFixed(1)}%
                </div>
              </div>
              <div className="rounded bg-[#f7f9fb] p-3">
                <div className="text-[11px] font-medium text-[#8a92a6]">Biodisponib.</div>
                <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#059669]">
                  {metrics.bioavailabilityScore.toFixed(1)}%
                </div>
              </div>
              <div className="rounded bg-[#f7f9fb] p-3">
                <div className="text-[11px] font-medium text-[#8a92a6]">Estabilidad</div>
                <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0f1f33]">
                  {metrics.thermalStability.toFixed(1)}%
                </div>
              </div>
              <div className="rounded bg-[#f7f9fb] p-3">
                <div className="text-[11px] font-medium text-[#8a92a6]">Vida útil</div>
                <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0f1f33]">
                  {metrics.shelfLifeMonths} m
                </div>
              </div>
              <div className="rounded bg-[#f7f9fb] p-3">
                <div className="text-[11px] font-medium text-[#8a92a6]">Costo unidad</div>
                <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0f1f33]">
                  ${metrics.estimatedUnitCostUsd.toFixed(3)}
                </div>
              </div>
            </div>

            {/* Live PK Curve */}
            <div className="mt-5 border-t border-[#e2e8f0] pt-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#0f1f33]">
                  Curva Farmacocinética Estimada
                </h3>
                <span className="font-mono text-[11px] tabular-nums text-[#6c7587]">
                  Cmax {metrics.cMaxMgL} mg/L · Tmax {metrics.tMaxHours}h
                </span>
              </div>
              <DualSplineChart data={metrics.pkCurve} height={175} idPrefix="form-pk" />
            </div>

            {/* Chemical Compatibility & Interactions */}
            <div className="mt-4 border-t border-[#e2e8f0] pt-4">
              <h3 className="mb-3 text-xs font-bold text-[#0f1f33]">
                Análisis de Compatibilidad Química
              </h3>
              {metrics.interactions.length === 0 ? (
                <div className="flex items-start gap-2.5 rounded bg-[#f0fdf4] p-3 text-xs text-[#166534]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-semibold">Sin incompatibilidades detectadas</div>
                    <div className="mt-0.5 opacity-90">
                      Los rangos de pH, temperatura y dosificación se encuentran dentro de especificaciones seguras.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {metrics.interactions.map((inter, idx) => {
                    const styles =
                      inter.severity === 'critica'
                        ? 'bg-[#fef2f2] text-[#991b1b]'
                        : inter.severity === 'advertencia'
                        ? 'bg-[#fffbeb] text-[#92400e]'
                        : 'bg-[#e0f2fe] text-[#1e3a8a]';
                    const Icon =
                      inter.severity === 'critica'
                        ? AlertTriangle
                        : inter.severity === 'advertencia'
                        ? Info
                        : CheckCircle2;
                    return (
                      <div key={idx} className={`flex items-start gap-2.5 rounded p-3 text-xs ${styles}`}>
                        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <div className="font-semibold">{inter.title}</div>
                          <div className="mt-0.5 leading-relaxed opacity-90">{inter.detail}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
