import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
} from 'lucide-react';
import {
  Ingredient,
  MedicineFormula,
  SynthesisBatch,
} from '../types/lab';
import { evaluateFormula } from '../utils/pharmaEngine';
import { VesselVisualizer } from '../components/VesselVisualizer';

interface SynthesisViewProps {
  formulas: MedicineFormula[];
  ingredients: Ingredient[];
  initialFormulaId?: string;
  onCompleteBatch: (batch: SynthesisBatch, deductions: Array<{ ingredientId: string; gramsUsed: number }>) => void;
  onNavigateFormulator: (formulaId: string) => void;
}

const STAGES = [
  { name: 'Pesaje analítico de precisión', detail: 'Verificación de pureza y dosificación gravimétrica de API y excipientes.' },
  { name: 'Disolución y mezcla primaria', detail: 'Incorporación progresiva bajo agitación magnética controlada.' },
  { name: 'Ajuste térmico y calibración de pH', detail: 'Estabilización en chaqueta térmica y lectura continua de electrodo.' },
  { name: 'Granulación y filtración', detail: 'Homogeneización de partícula / filtración estéril de 0.22 µm.' },
  { name: 'Control de calidad y envasado', detail: 'Evaluación final de uniformidad, pureza cromatográfica y sellado.' },
];

export const SynthesisView: React.FC<SynthesisViewProps> = ({
  formulas,
  ingredients,
  initialFormulaId,
  onCompleteBatch,
  onNavigateFormulator,
}) => {
  const [selectedId, setSelectedId] = useState(
    initialFormulaId && formulas.some((f) => f.id === initialFormulaId)
      ? initialFormulaId
      : formulas[0]?.id || ''
  );
  const [batchSize, setBatchSize] = useState(500);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [running, setRunning] = useState(false);
  const [completedBatch, setCompletedBatch] = useState<SynthesisBatch | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    if (initialFormulaId && formulas.some((f) => f.id === initialFormulaId)) {
      setSelectedId(initialFormulaId);
      setProgress(0);
      setRunning(false);
      setCompletedBatch(null);
      completedRef.current = false;
    }
  }, [initialFormulaId, formulas]);

  const formula = formulas.find((f) => f.id === selectedId) || formulas[0];
  const metrics = useMemo(
    () => (formula ? evaluateFormula(formula, ingredients) : null),
    [formula, ingredients]
  );

  const ingMap = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const requirements = useMemo(() => {
    if (!formula) return [];
    return formula.ingredients.map((item) => {
      const ing = ingMap.get(item.ingredientId);
      const gramsNeeded = Number(((item.amountMg * batchSize) / 1000).toFixed(1));
      const available = ing?.stockGrams ?? 0;
      return {
        ingredientId: item.ingredientId,
        name: ing?.name || 'Desconocido',
        gramsNeeded,
        available,
        sufficient: available >= gramsNeeded,
      };
    });
  }, [formula, batchSize, ingMap]);

  const allStockOk = requirements.every((r) => r.sufficient);

  useEffect(() => {
    if (!running || !formula || !metrics) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = Math.min(100, prev + 2.5);
        if (next >= 100 && !completedRef.current) {
          completedRef.current = true;
          setRunning(false);
          const purityVar = Number(((Math.random() - 0.3) * 1.4).toFixed(1));
          const purityAchieved = Number(
            Math.max(82, Math.min(99.6, metrics.purityScore + purityVar)).toFixed(1)
          );
          const yieldPercent = Number(
            Math.max(85, Math.min(99.0, 91 + metrics.viabilityScore * 0.065)).toFixed(1)
          );
          const finalPh = Number(
            (formula.process.targetPh + (Math.random() - 0.5) * 0.08).toFixed(2)
          );
          const peakTempC = Number(
            (formula.process.temperatureC + 0.3 + Math.random() * 0.9).toFixed(1)
          );
          const batchStatus =
            metrics.derivedStatus === 'Alerta Química' || purityAchieved < 91
              ? 'Retenido'
              : purityAchieved < 95.5
              ? 'Observación'
              : 'Conforme';

          const newBatch: SynthesisBatch = {
            id: `bat-${Date.now()}`,
            batchCode: `B-2612-${Math.floor(100 + Math.random() * 899)}`,
            formulaId: formula.id,
            formulaName: formula.name,
            formulaCode: formula.code,
            units: batchSize,
            purityAchieved,
            yieldPercent,
            finalPh,
            peakTempC,
            status: batchStatus,
            date: new Date().toISOString().slice(0, 10),
            operator: 'Dra. Elena Morales',
            notes:
              batchStatus === 'Conforme'
                ? 'Lote sintetizado sin desviaciones críticas. Apto para cuarentena y liberación.'
                : batchStatus === 'Observación'
                ? 'Pequeña desviación de pureza o viscosidad. Revisar parámetros de agitación.'
                : 'Se detectaron alertas químicas o baja pureza. Requiere reformulación.',
          };

          const deductions = requirements.map((r) => ({
            ingredientId: r.ingredientId,
            gramsUsed: r.gramsNeeded,
          }));
          setCompletedBatch(newBatch);
          onCompleteBatch(newBatch, deductions);
        }
        return next;
      });
    }, 110);

    return () => window.clearInterval(timer);
  }, [running, formula, metrics, batchSize, requirements, onCompleteBatch]);

  const currentStageIdx = Math.min(STAGES.length - 1, Math.floor((progress / 100) * STAGES.length));

  const liveTemp = formula
    ? (formula.process.temperatureC + (running ? Math.sin(progress * 0.25) * 0.6 : 0)).toFixed(1)
    : '24.0';

  const handleStart = () => {
    if (!allStockOk) return;
    if (progress >= 100) {
      setProgress(0);
      setCompletedBatch(null);
      completedRef.current = false;
    }
    setRunning(true);
  };

  const handleReset = () => {
    setRunning(false);
    setProgress(0);
    setCompletedBatch(null);
    completedRef.current = false;
  };

  if (!formula || !metrics) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-12 text-center text-sm text-[#6c7587]">
        Crea al menos una fórmula en el Formulador para ejecutar una síntesis.
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0f1f33]">
            Síntesis Molecular por Lotes
          </h1>
          <p className="mt-1 text-sm text-[#6c7587]">
            Ejecuta el proceso de fabricación en 5 etapas, verifica inventario de reactivos y registra el resultado en el historial de calidad.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateFormulator(formula.id)}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#d6dfe8] bg-white px-4 text-sm font-semibold text-[#0284c7] hover:bg-[#e0f2fe] whitespace-nowrap"
        >
          <FlaskConical className="h-4 w-4" />
          Ajustar Fórmula
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Config & Reactor Controls */}
        <div className="flex flex-col gap-6 xl:col-span-5">
          <div className="lab-card p-6">
            <h2 className="mb-4 text-base font-bold text-[#0f1f33]">
              Configuración del Lote
            </h2>

            <div className="flex flex-col gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
                  Fórmula a sintetizar
                </label>
                <select
                  disabled={running}
                  value={selectedId}
                  onChange={(e) => {
                    setSelectedId(e.target.value);
                    handleReset();
                  }}
                  className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:bg-white focus:outline-none disabled:opacity-60"
                >
                  {formulas.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} · {f.name} ({f.dosageForm})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
                  Tamaño del lote (unidades)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[100, 500, 1000, 5000].map((size) => (
                    <button
                      key={size}
                      type="button"
                      disabled={running}
                      onClick={() => {
                        setBatchSize(size);
                        handleReset();
                      }}
                      className={`rounded-lg py-2 font-mono text-xs font-semibold tabular-nums transition-colors ${
                        batchSize === size
                          ? 'bg-[#0284c7] text-white'
                          : 'bg-[#f2f5f8] text-[#6c7587] hover:text-[#0f1f33]'
                      } disabled:opacity-60`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-[#e2e8f0] pt-4">
              <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[#0f1f33]">
                <span>Reactivos requeridos</span>
                <span className="font-mono text-[#8a92a6]">{batchSize} u</span>
              </div>
              <div className="flex flex-col gap-2">
                {requirements.map((req) => (
                  <div
                    key={req.ingredientId}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#f7f9fb] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-[#0f1f33]">{req.name}</span>
                    <span
                      className={`shrink-0 font-mono tabular-nums font-semibold ${
                        req.sufficient ? 'text-[#15803d]' : 'text-[#dc2626]'
                      }`}
                    >
                      {req.gramsNeeded}g / {req.available.toFixed(0)}g
                    </span>
                  </div>
                ))}
              </div>
              {!allStockOk && (
                <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#fef2f2] p-3 text-xs text-[#991b1b]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Stock insuficiente para este tamaño de lote. Reduce la cantidad o repón reactivos.</span>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center gap-3">
              {!running ? (
                <button
                  type="button"
                  disabled={!allStockOk}
                  onClick={handleStart}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded bg-[#0284c7] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play className="h-4 w-4" />
                  {progress > 0 && progress < 100
                    ? 'Reanudar Síntesis'
                    : progress >= 100
                    ? 'Sintetizar Otro Lote'
                    : 'Iniciar Síntesis'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setRunning(false)}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded bg-[#d97706] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#b45309]"
                >
                  <Pause className="h-4 w-4" />
                  Pausar
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reiniciar simulación"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#d6dfe8] bg-white text-[#6c7587] hover:bg-[#f2f5f8] hover:text-[#0f1f33]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Reactor Live Stage & Result */}
        <div className="flex flex-col gap-6 xl:col-span-7">
          <div className="lab-card p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0f1f33]">
                  Reactor · {formula.name}
                </h2>
                <div className="text-xs text-[#8a92a6]">
                  {running ? STAGES[currentStageIdx].name : progress >= 100 ? 'Proceso completado' : 'En espera de inicio'}
                </div>
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums text-[#0284c7]">
                {Math.round(progress)}%
              </div>
            </div>

            {/* Smooth progress rail */}
            <div className="mb-5 h-2.5 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0284c7] to-[#059669] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>

            <VesselVisualizer
              dosageForm={formula.dosageForm}
              releaseProfile={formula.releaseProfile}
              liquidColorHex={metrics.liquidColorHex}
              totalMassMg={metrics.totalMassMg}
              targetPh={formula.process.targetPh}
              temperatureC={Number(liveTemp)}
              rpm={running ? formula.process.rpm : 120}
              isAgitating={running}
              label={`${formula.code} · ${batchSize} u`}
            />

            {/* 5-Stage Protocol Steps */}
            <div className="mt-6 flex flex-col gap-3">
              {STAGES.map((stage, idx) => {
                const done = progress >= (idx + 1) * 20;
                const active = running && currentStageIdx === idx;
                return (
                  <div
                    key={stage.name}
                    className={`flex items-start gap-3.5 rounded p-3.5 transition-colors ${
                      done
                        ? 'bg-[#f0fdf4]'
                        : active
                        ? 'bg-[#e0f2fe]'
                        : 'bg-[#f7f9fb]'
                    }`}
                  >
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                        done
                          ? 'bg-[#16a34a] text-white'
                          : active
                          ? 'bg-[#0284c7] text-white'
                          : 'bg-[#e2e8f0] text-[#64748b]'
                      }`}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#0f1f33]">
                        {stage.name}
                      </div>
                      <div className="mt-0.5 text-xs text-[#6c7587]">{stage.detail}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Completed Batch Summary */}
            {completedBatch && (
              <div className="mt-6 rounded-lg border border-[#dbeafe] bg-gradient-to-br from-[#f8faff] to-[#eef7f8] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#0284c7]">
                      Lote registrado en Estabilidad y pH
                    </div>
                    <h3 className="mt-0.5 font-mono text-lg font-bold text-[#0f1f33]">
                      {completedBatch.batchCode}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      completedBatch.status === 'Conforme'
                        ? 'text-[#15803d]'
                        : completedBatch.status === 'Observación'
                        ? 'text-[#b45309]'
                        : 'text-[#dc2626]'
                    }`}
                  >
                    {completedBatch.status === 'Conforme' ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <AlertTriangle className="h-4 w-4" />
                    )}
                    {completedBatch.status}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] text-[#8a92a6]">Pureza lograda</div>
                    <div className="font-mono text-base font-bold tabular-nums text-[#0f1f33]">
                      {completedBatch.purityAchieved}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8a92a6]">Rendimiento</div>
                    <div className="font-mono text-base font-bold tabular-nums text-[#059669]">
                      {completedBatch.yieldPercent}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8a92a6]">pH final</div>
                    <div className="font-mono text-base font-bold tabular-nums text-[#0f1f33]">
                      {completedBatch.finalPh}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8a92a6]">Temp. pico</div>
                    <div className="font-mono text-base font-bold tabular-nums text-[#0f1f33]">
                      {completedBatch.peakTempC} °C
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#6c7587]">{completedBatch.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
