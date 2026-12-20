import React, { useMemo, useState } from 'react';
import { Play, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  ClinicalTrialReport,
  Ingredient,
  MedicineFormula,
} from '../types/lab';
import { evaluateFormula, simulateDissolution } from '../utils/pharmaEngine';
import { DissolutionLineChart } from '../components/Charts';

interface TrialsViewProps {
  formulas: MedicineFormula[];
  ingredients: Ingredient[];
  trials: ClinicalTrialReport[];
  onSaveTrial: (report: ClinicalTrialReport) => void;
}

const MEDIA = [
  { label: 'Ácido Gástrico (pH 1.2)', ph: 1.2 },
  { label: 'Tampón Acetato (pH 4.5)', ph: 4.5 },
  { label: 'Fluido Intestinal (pH 6.8)', ph: 6.8 },
];

export const TrialsView: React.FC<TrialsViewProps> = ({
  formulas,
  ingredients,
  trials,
  onSaveTrial,
}) => {
  const [selectedId, setSelectedId] = useState(formulas[0]?.id || '');
  const [mediumPh, setMediumPh] = useState(6.8);
  const [tempC, setTempC] = useState(37);

  const formula = formulas.find((f) => f.id === selectedId) || formulas[0];
  const metrics = useMemo(
    () => (formula ? evaluateFormula(formula, ingredients) : null),
    [formula, ingredients]
  );

  const liveCurve = useMemo(() => {
    if (!formula || !metrics) return [];
    return simulateDissolution(formula, metrics, mediumPh, tempC);
  }, [formula, metrics, mediumPh, tempC]);

  const d30 = liveCurve.find((p) => p.minute === 30)?.percentDissolved ?? 0;
  const d60 = liveCurve.find((p) => p.minute === 60)?.percentDissolved ?? 0;

  const outcome = useMemo<'Cumple Especificación' | 'Revisión Requerida' | 'No Conforme'>(() => {
    if (!formula) return 'No Conforme';
    if (formula.releaseProfile === 'Entérica' && mediumPh < 2.5) {
      return d60 <= 10 ? 'Cumple Especificación' : 'No Conforme';
    }
    if (d60 >= 55 && d60 <= 99) return 'Cumple Especificación';
    return 'Revisión Requerida';
  }, [formula, mediumPh, d60]);

  const handleRunAndSave = () => {
    if (!formula || !metrics) return;
    const medObj = MEDIA.find((m) => m.ph === mediumPh) || MEDIA[2];
    const report: ClinicalTrialReport = {
      id: `trl-${Date.now()}`,
      reportCode: `ENS-26-${Math.floor(110 + Math.random() * 880)}`,
      formulaId: formula.id,
      formulaName: formula.name,
      mediumPh,
      mediumLabel: medObj.label,
      temperatureC: tempC,
      dissolutionAt30m: d30,
      dissolutionAt60m: d60,
      tolerabilityScore: Number(Math.min(98.5, metrics.safetyIndex * 0.99).toFixed(1)),
      outcome,
      date: new Date().toISOString().slice(0, 10),
      curve: liveCurve,
      summary:
        outcome === 'Cumple Especificación'
          ? `Liberación conforme en ${medObj.label} a ${tempC} °C (${d60}% a los 60 min).`
          : `Desviación detectada en ${medObj.label} (${d60}% a los 60 min). Revisar excipientes o recubrimiento.`,
    };
    onSaveTrial(report);
  };

  if (!formula || !metrics) return null;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0f1f33]">
          Ensayos de Disolución In-Vitro
        </h1>
        <p className="mt-1 text-sm text-[#6c7587]">
          Evalúa cómo se disuelve y libera tu medicamento en distintos medios fisiológicos antes de pasar a lotes piloto.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="lab-card flex flex-col gap-5 p-6 xl:col-span-4">
          <h2 className="text-base font-bold text-[#0f1f33]">Parámetros del Ensayo</h2>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
              Fórmula a evaluar
            </label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#d6dfe8] bg-[#f8fafc] px-3 text-sm text-[#0f1f33] focus:border-[#0284c7] focus:outline-none"
            >
              {formulas.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.code} · {f.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#6c7587]">
              Medio fisiológico
            </label>
            <div className="flex flex-col gap-2">
              {MEDIA.map((m) => (
                <button
                  key={m.ph}
                  type="button"
                  onClick={() => setMediumPh(m.ph)}
                  className={`rounded border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                    mediumPh === m.ph
                      ? 'border-[#0284c7] bg-[#e0f2fe] text-[#0284c7]'
                      : 'border-[#e2e8f0] bg-white text-[#6c7587] hover:bg-[#f2f5f8]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#6c7587]">Temperatura del baño</span>
              <span className="font-mono font-bold tabular-nums text-[#0f1f33]">
                {tempC} °C
              </span>
            </div>
            <input
              type="range"
              min={32}
              max={42}
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="lab-slider lab-slider-teal"
            />
          </div>

          <button
            type="button"
            onClick={handleRunAndSave}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded bg-[#0284c7] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0369a1]"
          >
            <Play className="h-4 w-4" />
            Registrar Informe de Ensayo
          </button>
        </div>

        <div className="lab-card p-6 xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0f1f33]">
                Curva de Disolución · {formula.name}
              </h2>
              <div className="mt-0.5 flex items-center gap-4 text-xs text-[#8a92a6]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#0284c7]" />
                  Perfil real estimado
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-[#94a3b8]" />
                  Referencia farmacopea
                </span>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                outcome === 'Cumple Especificación'
                  ? 'text-[#15803d]'
                  : outcome === 'No Conforme'
                  ? 'text-[#dc2626]'
                  : 'text-[#b45309]'
              }`}
            >
              {outcome === 'Cumple Especificación' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              {outcome}
            </span>
          </div>

          <DissolutionLineChart data={liveCurve} />

          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#e2e8f0] pt-4 sm:grid-cols-3">
            <div className="rounded bg-[#f7f9fb] p-3.5">
              <div className="text-xs text-[#8a92a6]">Disolución a 30 min</div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#0f1f33]">
                {d30}%
              </div>
            </div>
            <div className="rounded bg-[#f7f9fb] p-3.5">
              <div className="text-xs text-[#8a92a6]">Disolución a 60 min</div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#0284c7]">
                {d60}%
              </div>
            </div>
            <div className="rounded bg-[#f7f9fb] p-3.5">
              <div className="text-xs text-[#8a92a6]">Tolerabilidad estimada</div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#059669]">
                {metrics.safetyIndex.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Reports History */}
      <div className="lab-card overflow-hidden">
        <div className="border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="text-base font-bold text-[#0f1f33]">Historial de Ensayos Clínicos</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-xs font-semibold text-[#8a92a6]">
                <th className="px-6 py-3">Informe</th>
                <th className="px-4 py-3">Fórmula</th>
                <th className="px-4 py-3">Medio</th>
                <th className="px-4 py-3 text-right">30m / 60m</th>
                <th className="px-4 py-3">Resultado</th>
                <th className="px-6 py-3 text-right">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {trials.map((t) => (
                <tr key={t.id} className="hover:bg-[#f8faff]">
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#0284c7]">
                    {t.reportCode}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-[#0f1f33]">{t.formulaName}</td>
                  <td className="px-4 py-3.5 text-xs text-[#6c7587]">{t.mediumLabel}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0f1f33]">
                    {t.dissolutionAt30m}% / {t.dissolutionAt60m}%
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`text-xs font-semibold ${
                        t.outcome === 'Cumple Especificación'
                          ? 'text-[#15803d]'
                          : t.outcome === 'No Conforme'
                          ? 'text-[#dc2626]'
                          : 'text-[#b45309]'
                      }`}
                    >
                      {t.outcome}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs text-[#8a92a6]">
                    {t.date}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
