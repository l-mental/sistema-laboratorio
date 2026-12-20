import React, { useMemo, useRef, useState } from 'react';
import { Menu, Plus, Search, X } from 'lucide-react';
import { Ingredient, LabView, MedicineFormula } from '../types/lab';

interface TopBarProps {
  activeView: LabView;
  formulas: MedicineFormula[];
  ingredients: Ingredient[];
  onOpenMobileMenu: () => void;
  onNewFormula: () => void;
  onOpenFormula: (formulaId: string) => void;
  onNavigate: (view: LabView) => void;
}

const VIEW_LABELS: Record<LabView, string> = {
  panel: 'Panel de Control',
  formulador: 'Formulador',
  sintesis: 'Reactor de Síntesis',
  biblioteca: 'Fórmulas',
  reactivos: 'Reactivos',
  ensayos: 'Ensayos In-Vitro',
  estabilidad: 'Estabilidad y pH',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  formulas,
  ingredients,
  onOpenMobileMenu,
  onNewFormula,
  onOpenFormula,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { formulas: [], ingredients: [] };
    return {
      formulas: formulas
        .filter(
          (f) =>
            f.name.toLowerCase().includes(q) ||
            f.code.toLowerCase().includes(q) ||
            f.category.toLowerCase().includes(q)
        )
        .slice(0, 4),
      ingredients: ingredients
        .filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            i.chemicalFormula.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [query, formulas, ingredients]);

  const hasResults = results.formulas.length > 0 || results.ingredients.length > 0;

  return (
    <header className="sticky top-0 z-30 flex h-[58px] w-full items-center justify-between gap-4 border-b border-[#d6dfe8] bg-white px-4 sm:px-6">
      <div className="flex flex-1 items-center gap-3 overflow-hidden">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#d6dfe8] text-[#0f1f33] hover:bg-[#f2f5f8] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="hidden items-center gap-2 text-xs text-[#556578] whitespace-nowrap sm:flex">
          <span className="font-semibold text-[#0f1f33]">FarmaLab</span>
          <span aria-hidden="true" className="text-[#94a7ba]">/</span>
          <span className="font-medium text-[#0284c7]">{VIEW_LABELS[activeView]}</span>
        </div>

        <div className="relative ml-0 w-full max-w-[300px] sm:ml-4">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => window.setTimeout(() => setFocused(false), 160)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar fórmula, código o CAS..."
            className="h-8 w-full rounded border border-[#d6dfe8] bg-[#f7f9fb] pr-7 pl-8 text-xs text-[#0f1f33] placeholder-[#7c8c9e] transition-colors focus:border-[#0284c7] focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-[#7c8c9e] hover:text-[#0f1f33]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {focused && query.trim().length > 0 && (
            <div className="absolute top-10 left-0 right-0 z-50 overflow-hidden rounded border border-[#d6dfe8] bg-white shadow-lg">
              {!hasResults ? (
                <div className="px-3 py-2.5 text-xs text-[#556578]">
                  Sin resultados para «{query}».
                </div>
              ) : (
                <div className="divide-y divide-[#e6ecf2]">
                  {results.formulas.length > 0 && (
                    <div className="p-1.5">
                      <div className="px-2 pb-1 font-mono text-[10px] font-medium text-[#7c8c9e] uppercase">
                        Fórmulas
                      </div>
                      {results.formulas.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            onOpenFormula(f.id);
                            setQuery('');
                          }}
                          className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs hover:bg-[#f2f5f8]"
                        >
                          <span className="truncate font-medium text-[#0f1f33]">{f.name}</span>
                          <span className="ml-2 shrink-0 font-mono text-[11px] text-[#0284c7]">
                            {f.code}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {results.ingredients.length > 0 && (
                    <div className="p-1.5">
                      <div className="px-2 pb-1 font-mono text-[10px] font-medium text-[#7c8c9e] uppercase">
                        Reactivos
                      </div>
                      {results.ingredients.map((i) => (
                        <button
                          key={i.id}
                          type="button"
                          onClick={() => {
                            onNavigate('reactivos');
                            setQuery('');
                          }}
                          className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs hover:bg-[#f2f5f8]"
                        >
                          <span className="truncate font-medium text-[#0f1f33]">{i.name}</span>
                          <span className="ml-2 shrink-0 font-mono text-[11px] text-[#059669]">
                            {i.chemicalFormula}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onNewFormula}
          className="inline-flex h-8 items-center gap-1.5 rounded bg-[#0284c7] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0369a1] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284c7]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Nueva Fórmula</span>
        </button>

        <div className="hidden items-center gap-2.5 border-l border-[#d6dfe8] pl-3 md:flex">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-[#0284c7]/30 bg-[#0f1f33] font-mono text-[11px] font-semibold text-[#38bdf8]">
            EM
          </div>
          <div className="leading-tight">
            <div className="text-xs font-semibold text-[#0f1f33] whitespace-nowrap">
              Dra. Elena Morales
            </div>
            <div className="text-[10px] text-[#64748b] whitespace-nowrap">
              Química Farmacéutica
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
