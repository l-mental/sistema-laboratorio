import React, { useMemo, useState } from 'react';
import { Plus, Search, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { Ingredient, IngredientRole } from '../types/lab';

interface ReagentsViewProps {
  ingredients: Ingredient[];
  onRestock: (id: string, gramsToAdd: number) => void;
  onAddIngredient: (ingredient: Ingredient) => void;
}

export const ReagentsView: React.FC<ReagentsViewProps> = ({
  ingredients,
  onRestock,
  onAddIngredient,
}) => {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'todos' | IngredientRole>('todos');
  const [modalOpen, setModalOpen] = useState(false);

  const [formState, setFormState] = useState({
    name: '',
    role: 'activo' as IngredientRole,
    chemicalFormula: '',
    casNumber: '',
    molarWeight: 180,
    purity: 99.0,
    optimalPhMin: 5.5,
    optimalPhMax: 7.5,
    solubilityMgMl: 25,
    maxSafeDoseMg: 500,
    typicalDoseMg: 250,
    stockGrams: 500,
    costPerGram: 0.15,
    storageTemp: '15–25 °C',
    summary: '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ingredients.filter((i) => {
      if (roleFilter !== 'todos' && i.role !== roleFilter) return false;
      if (
        q &&
        !i.name.toLowerCase().includes(q) &&
        !i.chemicalFormula.toLowerCase().includes(q) &&
        !i.casNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [ingredients, query, roleFilter]);

  const lowStockCount = ingredients.filter((i) => i.stockGrams <= i.minStockGrams).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim()) return;
    const newIng: Ingredient = {
      id: `ing-custom-${Date.now()}`,
      name: formState.name.trim(),
      role: formState.role,
      chemicalFormula: formState.chemicalFormula.trim() || 'CₓHᵧO₂',
      casNumber: formState.casNumber.trim() || 'N/A',
      molarWeight: Number(formState.molarWeight) || 180,
      purity: Number(formState.purity) || 99,
      optimalPhMin: Number(formState.optimalPhMin) || 5,
      optimalPhMax: Number(formState.optimalPhMax) || 7.5,
      solubilityMgMl: Number(formState.solubilityMgMl) || 20,
      maxSafeDoseMg: Number(formState.maxSafeDoseMg) || 500,
      typicalDoseMg: Number(formState.typicalDoseMg) || 100,
      stockGrams: Number(formState.stockGrams) || 500,
      minStockGrams: 150,
      costPerGram: Number(formState.costPerGram) || 0.1,
      storageTemp: formState.storageTemp.trim() || '15–25 °C',
      lotNumber: `L-CUS-${Math.floor(1000 + Math.random() * 8999)}`,
      colorHex: formState.role === 'activo' ? '#0284c7' : '#059669',
      summary: formState.summary.trim() || 'Compuesto incorporado manualmente por el laboratorio.',
    };
    onAddIngredient(newIng);
    setModalOpen(false);
    setFormState({
      name: '',
      role: 'activo',
      chemicalFormula: '',
      casNumber: '',
      molarWeight: 180,
      purity: 99.0,
      optimalPhMin: 5.5,
      optimalPhMax: 7.5,
      solubilityMgMl: 25,
      maxSafeDoseMg: 500,
      typicalDoseMg: 250,
      stockGrams: 500,
      costPerGram: 0.15,
      storageTemp: '15–25 °C',
      summary: '',
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f1f33]">
            Reactivos e Insumos Químicos
          </h1>
          <p className="mt-1 text-sm text-[#6c7587]">
            {ingredients.length} compuestos registrados ·{' '}
            {lowStockCount > 0 ? `${lowStockCount} con stock bajo` : 'Todos los niveles óptimos'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0284c7] px-4 text-sm font-semibold text-white hover:bg-[#0369a1] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Nuevo Reactivo
        </button>
      </div>

      <div className="lab-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8a92a6]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar reactivo, fórmula o CAS..."
            className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] pr-3 pl-9 text-sm focus:border-[#0284c7] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1 rounded bg-[#f2f5f8] p-1">
          {(['todos', 'activo', 'excipiente', 'estabilizante', 'recubrimiento'] as const).map(
            (r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  roleFilter === r
                    ? 'bg-white text-[#0f1f33] shadow-sm'
                    : 'text-[#6c7587] hover:text-[#0f1f33]'
                }`}
              >
                {r === 'activo' ? 'Activos' : r}
              </button>
            )
          )}
        </div>
      </div>

      <div className="lab-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-xs font-semibold text-[#8a92a6]">
                <th className="px-6 py-3.5">Compuesto</th>
                <th className="px-4 py-3.5">Fórmula / CAS</th>
                <th className="px-4 py-3.5">Función</th>
                <th className="px-4 py-3.5 text-right">Pureza USP</th>
                <th className="px-4 py-3.5 text-right">pH óptimo</th>
                <th className="px-4 py-3.5 text-right">Stock disp.</th>
                <th className="px-6 py-3.5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {filtered.map((ing) => {
                const isLow = ing.stockGrams <= ing.minStockGrams;
                return (
                  <tr key={ing.id} className="hover:bg-[#f8faff]">
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-[#0f1f33]">{ing.name}</div>
                      <div className="text-xs text-[#8a92a6]">
                        Lote {ing.lotNumber} · {ing.storageTemp}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#0f1f33]">
                      <div className="font-semibold text-[#0284c7]">{ing.chemicalFormula}</div>
                      <div className="text-[11px] text-[#8a92a6]">{ing.casNumber}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs capitalize text-[#6c7587]">
                      {ing.role === 'activo' ? 'Principio activo' : ing.role}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0f1f33]">
                      {ing.purity.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#6c7587]">
                      {ing.optimalPhMin}–{ing.optimalPhMax}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 font-mono text-xs font-bold tabular-nums">
                        {isLow ? (
                          <span className="inline-flex items-center gap-1 text-[#d97706]">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {ing.stockGrams.toFixed(0)} g
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#15803d]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {ing.stockGrams.toFixed(0)} g
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onRestock(ing.id, 500)}
                        className="rounded-lg bg-[#ecfdf5] px-3 py-1.5 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#059669] hover:text-white whitespace-nowrap"
                      >
                        + Reponer 500g
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Custom Reagent Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/40 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-3">
              <h3 className="text-lg font-bold text-[#0f1f33]">
                Agregar Nuevo Reactivo
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#6c7587] hover:bg-[#f2f5f8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#6c7587]">
                  Nombre del compuesto *
                </label>
                <input
                  required
                  type="text"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="Ej. Curcumina Purificada 95%"
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm focus:border-[#0284c7] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6c7587]">
                  Función
                </label>
                <select
                  value={formState.role}
                  onChange={(e) => setFormState({ ...formState, role: e.target.value as IngredientRole })}
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm focus:border-[#0284c7] focus:outline-none"
                >
                  <option value="activo">Principio activo (API)</option>
                  <option value="excipiente">Excipiente</option>
                  <option value="estabilizante">Estabilizante</option>
                  <option value="recubrimiento">Recubrimiento</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6c7587]">
                  Fórmula química
                </label>
                <input
                  type="text"
                  value={formState.chemicalFormula}
                  onChange={(e) => setFormState({ ...formState, chemicalFormula: e.target.value })}
                  placeholder="C₂₁H₂₀O₆"
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 font-mono text-sm focus:border-[#0284c7] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6c7587]">
                  Dosis típica (mg)
                </label>
                <input
                  type="number"
                  value={formState.typicalDoseMg}
                  onChange={(e) => setFormState({ ...formState, typicalDoseMg: Number(e.target.value) })}
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 font-mono text-sm focus:border-[#0284c7] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6c7587]">
                  Stock inicial (g)
                </label>
                <input
                  type="number"
                  value={formState.stockGrams}
                  onChange={(e) => setFormState({ ...formState, stockGrams: Number(e.target.value) })}
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 font-mono text-sm focus:border-[#0284c7] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6c7587]">
                  pH mínimo óptimo
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formState.optimalPhMin}
                  onChange={(e) => setFormState({ ...formState, optimalPhMin: Number(e.target.value) })}
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 font-mono text-sm focus:border-[#0284c7] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#6c7587]">
                  pH máximo óptimo
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formState.optimalPhMax}
                  onChange={(e) => setFormState({ ...formState, optimalPhMax: Number(e.target.value) })}
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 font-mono text-sm focus:border-[#0284c7] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 rounded-lg border border-[#d6dfe8] px-4 text-sm font-medium text-[#6c7587] hover:bg-[#f2f5f8]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-10 rounded-lg bg-[#0284c7] px-5 text-sm font-semibold text-white hover:bg-[#0369a1]"
              >
                Registrar Reactivo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
