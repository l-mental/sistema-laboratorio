import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Plus,
  Star,
  Copy,
  Trash2,
  Atom,
  CheckCircle2,
  AlertTriangle,
  FileEdit,
  X,
} from 'lucide-react';
import { Ingredient, MedicineFormula } from '../types/lab';
import { CATEGORY_OPTIONS } from '../data/seedData';
import { evaluateFormula, exportFormulasCsv } from '../utils/pharmaEngine';

interface LibraryViewProps {
  formulas: MedicineFormula[];
  ingredients: Ingredient[];
  featuredId: string;
  onSelectFeatured: (id: string) => void;
  onNewFormula: () => void;
  onOpenFormula: (id: string) => void;
  onDuplicateFormula: (formula: MedicineFormula) => void;
  onDeleteFormula: (id: string) => void;
  onStartSynthesis: (id: string) => void;
  onToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  formulas,
  ingredients,
  featuredId,
  onSelectFeatured,
  onNewFormula,
  onOpenFormula,
  onDuplicateFormula,
  onDeleteFormula,
  onStartSynthesis,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [specFormula, setSpecFormula] = useState<MedicineFormula | null>(null);

  const ingMap = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return formulas
      .map((f) => ({ formula: f, metrics: evaluateFormula(f, ingredients) }))
      .filter(({ formula, metrics }) => {
        if (categoryFilter !== 'Todas' && formula.category !== categoryFilter) return false;
        if (statusFilter !== 'Todos' && metrics.derivedStatus !== statusFilter) return false;
        if (
          q &&
          !formula.name.toLowerCase().includes(q) &&
          !formula.code.toLowerCase().includes(q) &&
          !formula.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [formulas, ingredients, query, categoryFilter, statusFilter]);

  const handleExportCsv = () => {
    const csv = exportFormulasCsv(formulas, ingredients);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `farmalab-formulas-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Catálogo de fórmulas exportado a CSV.', 'success');
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f1f33]">
            Biblioteca de Fórmulas
          </h1>
          <p className="mt-1 text-sm text-[#6c7587]">
            Consulta, compara, exporta o duplica todas las composiciones farmacéuticas registradas en tu laboratorio.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#d6dfe8] bg-white px-4 text-sm font-medium text-[#0f1f33] hover:bg-[#f2f5f8] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onNewFormula}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0284c7] px-4 text-sm font-semibold text-white hover:bg-[#0369a1] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Nueva Fórmula
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="lab-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8a92a6]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre, código o indicación..."
            className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] pr-3 pl-9 text-sm focus:border-[#0284c7] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:outline-none"
          >
            <option value="Todas">Todas las categorías</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:outline-none"
          >
            <option value="Todos">Todos los estados</option>
            <option value="Aprobada">Aprobada</option>
            <option value="En Revisión">En Revisión</option>
            <option value="Alerta Química">Alerta Química</option>
          </select>
        </div>
      </div>

      {/* Grid of clean formula cards */}
      {rows.length === 0 ? (
        <div className="lab-card px-6 py-12 text-center">
          <p className="text-sm text-[#6c7587]">
            No hay fórmulas que coincidan con los filtros seleccionados.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ formula, metrics }) => {
            const isFeatured = formula.id === featuredId;
            return (
              <div
                key={formula.id}
                className="lab-card lab-card-hover flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#8a92a6]">
                        <span className="font-mono text-[#0284c7]">{formula.code}</span>
                        {' · '}
                        {formula.category}
                      </div>
                      <h2 className="mt-1 truncate text-lg font-bold text-[#0f1f33]">
                        {formula.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectFeatured(formula.id)}
                      title={isFeatured ? 'Destacada en panel' : 'Destacar'}
                      className={`shrink-0 rounded-lg p-2 transition-colors ${
                        isFeatured
                          ? 'bg-[#fef3c7] text-[#d97706]'
                          : 'text-[#9aa2b1] hover:bg-[#f2f5f8] hover:text-[#0284c7]'
                      }`}
                    >
                      <Star className="h-4 w-4" fill={isFeatured ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#6c7587]">
                    {formula.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6c7587]">
                    <span>{formula.dosageForm}</span>
                    <span aria-hidden="true">·</span>
                    <span>Liberación {formula.releaseProfile}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">pH {formula.process.targetPh.toFixed(1)}</span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#e2e8f0] py-3">
                    <div>
                      <div className="text-[11px] text-[#8a92a6]">Pureza</div>
                      <div className="font-mono text-sm font-bold tabular-nums text-[#0f1f33]">
                        {metrics.purityScore.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8a92a6]">Viabilidad</div>
                      <div className="font-mono text-sm font-bold tabular-nums text-[#0284c7]">
                        {metrics.viabilityScore.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8a92a6]">Masa</div>
                      <div className="font-mono text-sm font-bold tabular-nums text-[#0f1f33]">
                        {metrics.totalMassMg.toFixed(0)} mg
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      metrics.derivedStatus === 'Aprobada'
                        ? 'text-[#15803d]'
                        : metrics.derivedStatus === 'Alerta Química'
                        ? 'text-[#dc2626]'
                        : 'text-[#b45309]'
                    }`}
                  >
                    {metrics.derivedStatus === 'Aprobada' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : metrics.derivedStatus === 'Alerta Química' ? (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    ) : (
                      <FileEdit className="h-3.5 w-3.5" />
                    )}
                    {metrics.derivedStatus}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSpecFormula(formula)}
                      className="rounded-lg px-2 py-1.5 text-xs font-medium text-[#6c7587] hover:bg-[#f2f5f8] hover:text-[#0f1f33]"
                    >
                      Ficha
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenFormula(formula.id)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0284c7] hover:bg-[#e0f2fe]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartSynthesis(formula.id)}
                      title="Sintetizar lote"
                      className="rounded-lg p-1.5 text-[#059669] hover:bg-[#ecfdf5]"
                    >
                      <Atom className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateFormula(formula)}
                      title="Duplicar"
                      className="rounded-lg p-1.5 text-[#8a92a6] hover:bg-[#f2f5f8] hover:text-[#0f1f33]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteFormula(formula.id)}
                      title="Eliminar"
                      className="rounded-lg p-1.5 text-[#8a92a6] hover:bg-[#fef2f2] hover:text-[#dc2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Technical Sheet Modal */}
      {specFormula && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/40 p-4 backdrop-blur-[2px]"
          onClick={() => setSpecFormula(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-lg bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#e2e8f0] pb-4">
              <div>
                <div className="font-mono text-xs font-semibold text-[#0284c7]">
                  FICHA TÉCNICA · {specFormula.code}
                </div>
                <h3 className="mt-1 text-xl font-bold text-[#0f1f33]">
                  {specFormula.name}
                </h3>
                <div className="mt-0.5 text-xs text-[#6c7587]">
                  {specFormula.dosageForm} · Liberación {specFormula.releaseProfile} · {specFormula.category}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSpecFormula(null)}
                className="rounded-lg p-1.5 text-[#6c7587] hover:bg-[#f2f5f8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div>
                <div className="text-xs font-semibold text-[#8a92a6]">Descripción</div>
                <p className="mt-1 text-[#0f1f33]">{specFormula.description}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-[#8a92a6]">Indicación terapéutica</div>
                <p className="mt-1 text-[#0f1f33]">{specFormula.targetIndication || 'Uso magistral bajo evaluación.'}</p>
              </div>

              <div>
                <div className="mb-2 text-xs font-semibold text-[#8a92a6]">
                  Composición cualitativa y cuantitativa (por unidad)
                </div>
                <div className="divide-y divide-[#e2e8f0] rounded border border-[#e2e8f0]">
                  {specFormula.ingredients.map((item) => {
                    const ing = ingMap.get(item.ingredientId);
                    return (
                      <div key={item.ingredientId} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                        <div>
                          <div className="font-semibold text-[#0f1f33]">{ing?.name || item.ingredientId}</div>
                          <div className="font-mono text-[11px] text-[#8a92a6]">
                            {ing?.chemicalFormula} · CAS {ing?.casNumber}
                          </div>
                        </div>
                        <span className="font-mono font-bold tabular-nums text-[#0f1f33]">
                          {item.amountMg} mg
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded bg-[#f7f9fb] p-4 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-[#8a92a6]">Temperatura</span>
                  <div className="font-mono font-bold text-[#0f1f33]">{specFormula.process.temperatureC} °C</div>
                </div>
                <div>
                  <span className="text-[#8a92a6]">pH objetivo</span>
                  <div className="font-mono font-bold text-[#059669]">{specFormula.process.targetPh.toFixed(1)}</div>
                </div>
                <div>
                  <span className="text-[#8a92a6]">Agitación</span>
                  <div className="font-mono font-bold text-[#0f1f33]">{specFormula.process.agitationMinutes} min</div>
                </div>
                <div>
                  <span className="text-[#8a92a6]">Velocidad</span>
                  <div className="font-mono font-bold text-[#0f1f33]">{specFormula.process.rpm} rpm</div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 rounded-lg border border-[#d6dfe8] px-4 text-sm font-medium text-[#0f1f33] hover:bg-[#f2f5f8]"
              >
                Imprimir
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenFormula(specFormula.id);
                  setSpecFormula(null);
                }}
                className="h-10 rounded-lg bg-[#0284c7] px-4 text-sm font-semibold text-white hover:bg-[#0369a1]"
              >
                Abrir en Formulador
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
