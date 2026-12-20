import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import {
  ClinicalTrialReport,
  Ingredient,
  LabView,
  MedicineFormula,
  SynthesisBatch,
} from './types/lab';
import {
  INITIAL_BATCHES,
  INITIAL_FORMULAS,
  INITIAL_INGREDIENTS,
  INITIAL_TRIALS,
} from './data/seedData';
import { loadStored, saveStored } from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './views/DashboardView';
import { FormulatorView } from './views/FormulatorView';
import { SynthesisView } from './views/SynthesisView';
import { LibraryView } from './views/LibraryView';
import { ReagentsView } from './views/ReagentsView';
import { TrialsView } from './views/TrialsView';
import { StabilityView } from './views/StabilityView';

interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

function buildEmptyFormula(): MedicineFormula {
  const codeNum = Math.floor(100 + Math.random() * 899);
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `fml-${Date.now()}`,
    code: `FRM-${codeNum}`,
    name: '',
    category: 'Analgésico',
    dosageForm: 'Cápsula',
    releaseProfile: 'Inmediata',
    description: '',
    targetIndication: '',
    ingredients: [
      { ingredientId: 'ing-paracetamol', amountMg: 500 },
      { ingredientId: 'ing-celulosa', amountMg: 120 },
    ],
    process: { temperatureC: 23, agitationMinutes: 30, targetPh: 6.5, rpm: 380 },
    createdAt: today,
    updatedAt: today,
    author: 'Dra. Elena Morales',
    status: 'Borrador',
    batchesCount: 0,
  };
}

export default function App() {
  const [formulas, setFormulas] = useState<MedicineFormula[]>(() =>
    loadStored('formulas', INITIAL_FORMULAS)
  );
  const [ingredients, setIngredients] = useState<Ingredient[]>(() =>
    loadStored('ingredients', INITIAL_INGREDIENTS)
  );
  const [batches, setBatches] = useState<SynthesisBatch[]>(() =>
    loadStored('batches', INITIAL_BATCHES)
  );
  const [trials, setTrials] = useState<ClinicalTrialReport[]>(() =>
    loadStored('trials', INITIAL_TRIALS)
  );
  const [featuredId, setFeaturedId] = useState<string>(() =>
    loadStored('featuredId', INITIAL_FORMULAS[0].id)
  );

  const [activeView, setActiveView] = useState<LabView>('panel');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [editingFormula, setEditingFormula] = useState<MedicineFormula | null>(null);
  const [editingIsNew, setEditingIsNew] = useState(false);
  const [synthesisTargetId, setSynthesisTargetId] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Sync changes to localStorage
  useEffect(() => saveStored('formulas', formulas), [formulas]);
  useEffect(() => saveStored('ingredients', ingredients), [ingredients]);
  useEffect(() => saveStored('batches', batches), [batches]);
  useEffect(() => saveStored('trials', trials), [trials]);
  useEffect(() => saveStored('featuredId', featuredId), [featuredId]);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'warning' = 'success') => {
      const id = Date.now();
      setToast({ id, message, tone });
      window.setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3200);
    },
    []
  );

  const lowStockCount = useMemo(
    () => ingredients.filter((i) => i.stockGrams <= i.minStockGrams).length,
    [ingredients]
  );

  const handleOpenNewFormula = useCallback(() => {
    setEditingFormula(buildEmptyFormula());
    setEditingIsNew(true);
    setActiveView('formulador');
  }, []);

  const handleOpenFormula = useCallback(
    (formulaId?: string) => {
      if (!formulaId) {
        handleOpenNewFormula();
        return;
      }
      const found = formulas.find((f) => f.id === formulaId);
      if (found) {
        setEditingFormula({ ...found, ingredients: found.ingredients.map((i) => ({ ...i })), process: { ...found.process } });
        setEditingIsNew(false);
        setActiveView('formulador');
      } else {
        handleOpenNewFormula();
      }
    },
    [formulas, handleOpenNewFormula]
  );

  const handleSaveFormula = useCallback(
    (saved: MedicineFormula) => {
      setFormulas((prev) => {
        const exists = prev.some((f) => f.id === saved.id);
        if (exists) {
          return prev.map((f) => (f.id === saved.id ? saved : f));
        }
        return [saved, ...prev];
      });
      setEditingFormula(saved);
      setEditingIsNew(false);
      setFeaturedId(saved.id);
      showToast(`Fórmula «${saved.name}» guardada en la biblioteca.`, 'success');
    },
    [showToast]
  );

  const handleDuplicateFormula = useCallback(
    (source: MedicineFormula) => {
      const copy: MedicineFormula = {
        ...source,
        id: `fml-${Date.now()}`,
        code: `${source.code.slice(0, 3)}-${Math.floor(100 + Math.random() * 899)}`,
        name: `${source.name} (Copia)`,
        ingredients: source.ingredients.map((i) => ({ ...i })),
        process: { ...source.process },
        createdAt: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString().slice(0, 10),
        batchesCount: 0,
      };
      setFormulas((prev) => [copy, ...prev]);
      showToast(`Se creó una copia: «${copy.name}».`, 'info');
    },
    [showToast]
  );

  const handleDeleteFormula = useCallback(
    (id: string) => {
      if (formulas.length <= 1) {
        showToast('El laboratorio debe conservar al menos una fórmula.', 'warning');
        return;
      }
      const target = formulas.find((f) => f.id === id);
      setFormulas((prev) => prev.filter((f) => f.id !== id));
      if (featuredId === id) {
        const next = formulas.find((f) => f.id !== id);
        if (next) setFeaturedId(next.id);
      }
      showToast(`Fórmula «${target?.name || ''}» eliminada.`, 'info');
    },
    [formulas, featuredId, showToast]
  );

  const handleStartSynthesis = useCallback((formulaOrId: string | MedicineFormula) => {
    const id = typeof formulaOrId === 'string' ? formulaOrId : formulaOrId.id;
    setSynthesisTargetId(id);
    setActiveView('sintesis');
  }, []);

  const handleCompleteBatch = useCallback(
    (
      newBatch: SynthesisBatch,
      deductions: Array<{ ingredientId: string; gramsUsed: number }>
    ) => {
      setBatches((prev) => [newBatch, ...prev]);
      setFormulas((prev) =>
        prev.map((f) =>
          f.id === newBatch.formulaId ? { ...f, batchesCount: f.batchesCount + 1 } : f
        )
      );
      setIngredients((prev) =>
        prev.map((ing) => {
          const match = deductions.find((d) => d.ingredientId === ing.id);
          if (!match) return ing;
          return {
            ...ing,
            stockGrams: Math.max(0, Number((ing.stockGrams - match.gramsUsed).toFixed(1))),
          };
        })
      );
      showToast(`Lote ${newBatch.batchCode} sintetizado y registrado.`, 'success');
    },
    [showToast]
  );

  const handleRestock = useCallback(
    (id: string, gramsToAdd: number) => {
      setIngredients((prev) =>
        prev.map((i) =>
          i.id === id ? { ...i, stockGrams: Number((i.stockGrams + gramsToAdd).toFixed(1)) } : i
        )
      );
      showToast(`Stock repuesto (+${gramsToAdd} g).`, 'success');
    },
    [showToast]
  );

  const handleAddIngredient = useCallback(
    (newIng: Ingredient) => {
      setIngredients((prev) => [newIng, ...prev]);
      showToast(`Reactivo «${newIng.name}» incorporado al catálogo.`, 'success');
    },
    [showToast]
  );

  const handleSaveTrial = useCallback(
    (report: ClinicalTrialReport) => {
      setTrials((prev) => [report, ...prev]);
      showToast(`Informe ${report.reportCode} registrado en ensayos clínicos.`, 'success');
    },
    [showToast]
  );

  const handleSelectView = useCallback(
    (view: LabView) => {
      if (view === 'formulador' && !editingFormula) {
        const defaultF = formulas.find((f) => f.id === featuredId) || formulas[0];
        if (defaultF) {
          setEditingFormula({
            ...defaultF,
            ingredients: defaultF.ingredients.map((i) => ({ ...i })),
            process: { ...defaultF.process },
          });
          setEditingIsNew(false);
        } else {
          setEditingFormula(buildEmptyFormula());
          setEditingIsNew(true);
        }
      }
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [editingFormula, formulas, featuredId]
  );

  const activeFormulatorFormula = editingFormula || formulas[0] || buildEmptyFormula();

  return (
    <div className="lab-bench-bg flex min-h-screen w-full text-[#0f1f33]">
      <Sidebar
        activeView={activeView}
        onSelect={handleSelectView}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        formulaCount={formulas.length}
        lowStockCount={lowStockCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeView={activeView}
          formulas={formulas}
          ingredients={ingredients}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNewFormula={handleOpenNewFormula}
          onOpenFormula={(id) => handleOpenFormula(id)}
          onNavigate={handleSelectView}
        />

        <main className="flex-1">
          {activeView === 'panel' && (
            <DashboardView
              formulas={formulas}
              ingredients={ingredients}
              batches={batches}
              featuredId={featuredId}
              onSelectFeatured={(id) => {
                setFeaturedId(id);
                showToast('Fórmula destacada actualizada en el panel.', 'info');
              }}
              onOpenFormulator={handleOpenFormula}
              onStartSynthesis={(id) => handleStartSynthesis(id)}
              onOpenLibrary={() => handleSelectView('biblioteca')}
            />
          )}

          {activeView === 'formulador' && (
            <FormulatorView
              key={activeFormulatorFormula.id}
              initialFormula={activeFormulatorFormula}
              isNew={editingIsNew}
              catalog={ingredients}
              onSave={handleSaveFormula}
              onClone={handleDuplicateFormula}
              onStartSynthesis={(f) => handleStartSynthesis(f)}
              onToast={showToast}
            />
          )}

          {activeView === 'sintesis' && (
            <SynthesisView
              formulas={formulas}
              ingredients={ingredients}
              initialFormulaId={synthesisTargetId}
              onCompleteBatch={handleCompleteBatch}
              onNavigateFormulator={(id) => handleOpenFormula(id)}
            />
          )}

          {activeView === 'biblioteca' && (
            <LibraryView
              formulas={formulas}
              ingredients={ingredients}
              featuredId={featuredId}
              onSelectFeatured={(id) => {
                setFeaturedId(id);
                showToast('Fórmula destacada en el panel principal.', 'info');
              }}
              onNewFormula={handleOpenNewFormula}
              onOpenFormula={(id) => handleOpenFormula(id)}
              onDuplicateFormula={handleDuplicateFormula}
              onDeleteFormula={handleDeleteFormula}
              onStartSynthesis={(id) => handleStartSynthesis(id)}
              onToast={showToast}
            />
          )}

          {activeView === 'reactivos' && (
            <ReagentsView
              ingredients={ingredients}
              onRestock={handleRestock}
              onAddIngredient={handleAddIngredient}
            />
          )}

          {activeView === 'ensayos' && (
            <TrialsView
              formulas={formulas}
              ingredients={ingredients}
              trials={trials}
              onSaveTrial={handleSaveTrial}
            />
          )}

          {activeView === 'estabilidad' && <StabilityView batches={batches} />}
        </main>
      </div>

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#d6dfe8] bg-white px-4 py-3 text-sm font-medium text-[#0f1f33] shadow-xl"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16a34a]" />
          ) : toast.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#d97706]" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#0284c7]" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
