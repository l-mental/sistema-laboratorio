import React, { useMemo, useState } from 'react';
import {
  FlaskConical,
  ArrowRight,
  Star,
  AlertTriangle,
  CheckCircle2,
  FileEdit,
  Atom,
} from 'lucide-react';
import {
  Ingredient,
  MedicineFormula,
  PKPoint,
  SynthesisBatch,
} from '../types/lab';
import { evaluateFormula } from '../utils/pharmaEngine';
import {
  DosageDonutChart,
  DualSplineChart,
  KpiRing,
  StabilityBarChart,
} from '../components/Charts';
import { VesselVisualizer } from '../components/VesselVisualizer';

interface DashboardViewProps {
  formulas: MedicineFormula[];
  ingredients: Ingredient[];
  batches: SynthesisBatch[];
  featuredId: string;
  onSelectFeatured: (id: string) => void;
  onOpenFormulator: (formulaId?: string) => void;
  onStartSynthesis: (formulaId: string) => void;
  onOpenLibrary: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  formulas,
  ingredients,
  batches,
  featuredId,
  onSelectFeatured,
  onOpenFormulator,
  onStartSynthesis,
  onOpenLibrary,
}) => {
  const [chartSelection, setChartSelection] = useState<string>('avg');

  const evaluated = useMemo(
    () =>
      formulas.map((f) => ({
        formula: f,
        metrics: evaluateFormula(f, ingredients),
      })),
    [formulas, ingredients]
  );

  const featuredEntry = useMemo(
    () =>
      evaluated.find((e) => e.formula.id === featuredId) || evaluated[0] || null,
    [evaluated, featuredId]
  );

  const summary = useMemo(() => {
    const count = evaluated.length;
    if (count === 0) {
      return { avgPurity: 0, avgBio: 0, avgViability: 0, totalBatches: batches.length };
    }
    const avgPurity =
      evaluated.reduce((acc, e) => acc + e.metrics.purityScore, 0) / count;
    const avgBio =
      evaluated.reduce((acc, e) => acc + e.metrics.bioavailabilityScore, 0) / count;
    const avgViability =
      evaluated.reduce((acc, e) => acc + e.metrics.viabilityScore, 0) / count;
    return {
      avgPurity: Number(avgPurity.toFixed(1)),
      avgBio: Number(avgBio.toFixed(1)),
      avgViability: Number(avgViability.toFixed(1)),
      totalBatches: batches.length,
    };
  }, [evaluated, batches]);

  const activePkCurve: PKPoint[] = useMemo(() => {
    if (chartSelection !== 'avg') {
      const target = evaluated.find((e) => e.formula.id === chartSelection);
      if (target) return target.metrics.pkCurve;
    }
    const baseHours = evaluated[0]?.metrics.pkCurve || [];
    if (baseHours.length === 0) return [];
    return baseHours.map((pt, idx) => {
      const meanConc =
        evaluated.reduce(
          (acc, e) => acc + (e.metrics.pkCurve[idx]?.plasmaConcentration ?? 0),
          0
        ) / evaluated.length;
      const meanBio =
        evaluated.reduce(
          (acc, e) => acc + (e.metrics.pkCurve[idx]?.bioavailability ?? 0),
          0
        ) / evaluated.length;
      return {
        hour: pt.hour,
        label: pt.label,
        plasmaConcentration: Number(meanConc.toFixed(1)),
        bioavailability: Number(meanBio.toFixed(1)),
      };
    });
  }, [chartSelection, evaluated]);

  const activeChartPeak = useMemo(() => {
    let maxC = 0;
    for (const pt of activePkCurve) {
      if (pt.plasmaConcentration > maxC) maxC = pt.plasmaConcentration;
    }
    return maxC.toFixed(1);
  }, [activePkCurve]);

  const donutSegments = useMemo(() => {
    const solids = formulas.filter(
      (f) => f.dosageForm === 'Cápsula' || f.dosageForm === 'Comprimido'
    ).length;
    const liquids = formulas.filter(
      (f) => f.dosageForm === 'Jarabe' || f.dosageForm === 'Gotas Orales'
    ).length;
    const others = formulas.filter(
      (f) => f.dosageForm === 'Gel Tópico' || f.dosageForm === 'Inyectable IV'
    ).length;
    return [
      { label: 'Sólidos orales', count: solids, color: '#0284c7' },
      { label: 'Líquidos orales', count: liquids, color: '#059669' },
      { label: 'Tópicos / IV', count: others, color: '#475569' },
    ];
  }, [formulas]);

  const renderStatusLabel = (status: string) => {
    if (status === 'Aprobada') {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#059669]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Aprobada
        </span>
      );
    }
    if (status === 'Alerta Química') {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#dc2626]">
          <AlertTriangle className="h-3.5 w-3.5" />
          Alerta Química
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#b45309]">
        <FileEdit className="h-3.5 w-3.5" />
        {status}
      </span>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-5 sm:px-6">
      {/* Precision Laboratory Command Banner */}
      <section className="lab-dark-grid relative overflow-hidden rounded-lg border border-[#1e334d] px-6 py-6 text-white sm:px-7">
        {/* Crisp scientific hexagonal lattice motif */}
        <svg
          viewBox="0 0 320 140"
          className="pointer-events-none absolute top-0 right-4 h-full w-64 opacity-20"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.2"
          aria-hidden="true"
        >
          <polygon points="70,22 106,42 106,82 70,102 34,82 34,42" />
          <polygon points="142,22 178,42 178,82 142,102 106,82 106,42" />
          <polygon points="106,82 142,102 142,142 106,162 70,142 70,102" />
          <polygon points="214,22 250,42 250,82 214,102 178,82 178,42" />
          <circle cx="70" cy="62" r="14" strokeDasharray="3 3" />
          <circle cx="142" cy="62" r="3" fill="#38bdf8" />
          <circle cx="214" cy="62" r="3" fill="#10b981" />
          <line x1="250" y1="62" x2="290" y2="42" />
          <line x1="250" y1="82" x2="290" y2="104" />
        </svg>

        <div className="relative z-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h1
              className="text-2xl font-semibold tracking-tight text-white sm:text-[26px]"
              style={{ textWrap: 'balance' }}
            >
              Laboratorio de Formulación Farmacéutica
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              Entorno analítico para combinar principios activos, verificar compatibilidad ácido-base, modelar curvas farmacocinéticas y registrar lotes de síntesis.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenFormulator()}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded border border-[#38bdf8]/40 bg-[#0284c7] px-4 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#0369a1] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#38bdf8]"
          >
            <FlaskConical className="h-4 w-4" />
            Abrir Formulador
          </button>
        </div>
      </section>

      {/* 4 Precision Instrument KPI Panels */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="lab-card lab-card-hover flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-medium tracking-wider text-[#64748b] uppercase">
              Fórmulas activas
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#0f1f33]">
                {formulas.length}
              </span>
              <span className="font-mono text-[11px] text-[#64748b]">reg.</span>
            </div>
          </div>
          <KpiRing percent={Math.min(100, formulas.length * 10)} color="cobalt" />
        </div>

        <div className="lab-card lab-card-hover flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-medium tracking-wider text-[#64748b] uppercase">
              Pureza promedio
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#0f1f33]">
                {summary.avgPurity.toFixed(1)}
              </span>
              <span className="font-mono text-[11px] text-[#64748b]">% USP</span>
            </div>
          </div>
          <KpiRing percent={summary.avgPurity} color="teal" />
        </div>

        <div className="lab-card lab-card-hover flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-medium tracking-wider text-[#64748b] uppercase">
              Lotes sintetizados
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#0f1f33]">
                {summary.totalBatches}
              </span>
              <span className="font-mono text-[11px] text-[#64748b]">lotes</span>
            </div>
          </div>
          <KpiRing percent={Math.min(100, summary.totalBatches * 8)} color="cobalt" />
        </div>

        <div className="lab-card lab-card-hover flex items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-medium tracking-wider text-[#64748b] uppercase">
              Biodisponibilidad
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#0f1f33]">
                {summary.avgBio.toFixed(1)}
              </span>
              <span className="font-mono text-[11px] text-[#64748b]">% media</span>
            </div>
          </div>
          <KpiRing percent={summary.avgBio} color="teal" />
        </div>
      </div>

      {/* 12-Col Lab Analysis Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left 8 Columns */}
        <div className="flex flex-col gap-5 xl:col-span-8">
          <div className="lab-card p-5">
            <div className="mb-4 flex flex-col gap-3 border-b border-[#e6ecf2] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-mono text-[10px] font-medium tracking-wider text-[#64748b] uppercase">
                  Espectro farmacocinético (0h – 24h)
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-mono text-xl font-semibold tabular-nums text-[#0f1f33]">
                    {activeChartPeak}
                  </span>
                  <span className="font-mono text-[11px] text-[#64748b]">mg/L Cmax estimada</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-3 text-[11px] font-medium text-[#556578]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-3 bg-[#0284c7]" />
                    Concentración
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-0.5 w-3 border-t-2 border-dashed border-[#059669]" />
                    Biodisponibilidad
                  </span>
                </div>

                <select
                  value={chartSelection}
                  onChange={(e) => setChartSelection(e.target.value)}
                  aria-label="Seleccionar fórmula para gráfico"
                  className="h-8 rounded border border-[#d6dfe8] bg-[#f7f9fb] px-2.5 text-xs font-medium text-[#0f1f33] focus:border-[#0284c7] focus:outline-none"
                >
                  <option value="avg">Promedio del Laboratorio</option>
                  {formulas.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} · {f.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <DualSplineChart data={activePkCurve} height={240} idPrefix="dash-pk" />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="lab-card p-5">
              <div className="mb-3 flex items-center justify-between border-b border-[#e6ecf2] pb-2.5">
                <h2 className="text-sm font-semibold text-[#0f1f33]">
                  Formas Farmacéuticas
                </h2>
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="text-xs font-medium text-[#0284c7] hover:underline whitespace-nowrap"
                >
                  Ver catálogo
                </button>
              </div>
              <DosageDonutChart segments={donutSegments} />
            </div>

            <div className="lab-card p-5">
              <div className="mb-2 flex items-center justify-between border-b border-[#e6ecf2] pb-2.5">
                <h2 className="text-sm font-semibold text-[#0f1f33]">
                  Control de Lotes
                </h2>
                <span className="font-mono text-[11px] text-[#64748b]">
                  n = {Math.min(7, batches.length)}
                </span>
              </div>
              <StabilityBarChart batches={batches} />
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Active Sample Technical Certificate Card */}
        <div className="xl:col-span-4">
          {featuredEntry ? (
            <div className="lab-card flex h-full flex-col justify-between overflow-hidden">
              <div>
                {/* Dark calibrated sample header */}
                <div className="flex items-center justify-between border-b border-[#1e334d] bg-[#0f1f33] px-5 py-3 text-white">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] tracking-wider text-[#38bdf8] uppercase">
                      Muestra activa · {featuredEntry.formula.code}
                    </div>
                    <div className="mt-0.5 truncate text-base font-semibold">
                      {featuredEntry.formula.name}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-300">
                    {featuredEntry.formula.category}
                  </span>
                </div>

                {/* Live optical preview inside sample card */}
                <div className="p-4 pb-0">
                  <VesselVisualizer
                    dosageForm={featuredEntry.formula.dosageForm}
                    releaseProfile={featuredEntry.formula.releaseProfile}
                    liquidColorHex={featuredEntry.metrics.liquidColorHex}
                    totalMassMg={featuredEntry.metrics.totalMassMg}
                    targetPh={featuredEntry.formula.process.targetPh}
                    temperatureC={featuredEntry.formula.process.temperatureC}
                    rpm={featuredEntry.formula.process.rpm}
                    label={featuredEntry.formula.dosageForm}
                  />
                </div>

                {/* Precision Analytical Spec Sheet Rows */}
                <div className="divide-y divide-[#e6ecf2] px-5 pt-3 pb-2 text-xs">
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#556578]">Fórmula molecular</span>
                    <span className="font-mono font-semibold text-[#0f1f33]">
                      {featuredEntry.metrics.molecularFormulaSummary}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#556578]">Peso molar medio</span>
                    <span className="font-mono tabular-nums text-[#0f1f33]">
                      {featuredEntry.metrics.estimatedMolarWeight} g/mol
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#556578]">Solubilidad acuosa</span>
                    <span className="font-mono tabular-nums text-[#0f1f33]">
                      {featuredEntry.metrics.solubilityMgMl} mg/mL
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-[#556578]">Vida útil estimada</span>
                    <span className="font-mono tabular-nums text-[#0f1f33]">
                      {featuredEntry.metrics.shelfLifeMonths} meses
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#556578]">Viabilidad global</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-base font-bold tabular-nums text-[#0284c7]">
                        {featuredEntry.metrics.viabilityScore.toFixed(1)}%
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-[#059669]">
                        {featuredEntry.metrics.derivedStatus}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 border-t border-[#e6ecf2] bg-[#f7f9fb] p-4">
                <button
                  type="button"
                  onClick={() => onOpenFormulator(featuredEntry.formula.id)}
                  className="inline-flex h-9 items-center justify-center rounded border border-[#0284c7] bg-[#0284c7] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0369a1] whitespace-nowrap"
                >
                  Editar Fórmula
                </button>
                <button
                  type="button"
                  onClick={() => onStartSynthesis(featuredEntry.formula.id)}
                  className="inline-flex h-9 items-center justify-center rounded border border-[#059669] bg-[#059669] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#047857] whitespace-nowrap"
                >
                  Ejecutar Síntesis
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Compact Registered Formulas Ledger Table */}
      <div className="lab-card overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-[#d6dfe8] bg-[#f7f9fb] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#0f1f33]">
              Registro de Fórmulas del Laboratorio
            </h2>
            <p className="text-xs text-[#64748b]">
              Selecciona una muestra para inspeccionar sus parámetros o abrirla en el Formulador.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284c7] hover:underline whitespace-nowrap"
          >
            Ver biblioteca completa
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#d6dfe8] bg-[#f1f5f9] font-mono text-[10px] font-semibold tracking-wider text-[#556578] uppercase">
                <th className="px-5 py-2.5">Código</th>
                <th className="px-4 py-2.5">Nombre / Categoría</th>
                <th className="px-4 py-2.5">Forma y liberación</th>
                <th className="px-4 py-2.5 text-right">Masa dosis</th>
                <th className="px-4 py-2.5 text-right">Pureza USP</th>
                <th className="px-4 py-2.5 text-right">Viabilidad</th>
                <th className="px-4 py-2.5">Estado</th>
                <th className="px-5 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e6ecf2]">
              {evaluated.slice(0, 6).map(({ formula, metrics }) => {
                const isFeatured = formula.id === featuredEntry?.formula.id;
                return (
                  <tr key={formula.id} className="transition-colors hover:bg-[#f7fafe]">
                    <td className="px-5 py-3 font-mono font-semibold text-[#0284c7]">
                      {formula.code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0f1f33]">{formula.name}</div>
                      <div className="text-[11px] text-[#64748b]">{formula.category}</div>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">
                      {formula.dosageForm} · {formula.releaseProfile}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0f1f33]">
                      {metrics.totalMassMg.toFixed(0)} mg
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0f1f33]">
                      {metrics.purityScore.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#0284c7]">
                      {metrics.viabilityScore.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3">
                      {renderStatusLabel(metrics.derivedStatus)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectFeatured(formula.id)}
                          title={isFeatured ? 'Muestra activa' : 'Fijar como muestra activa'}
                          aria-label="Fijar como muestra activa"
                          className={`rounded p-1.5 transition-colors ${
                            isFeatured
                              ? 'bg-amber-50 text-amber-600'
                              : 'text-[#64748b] hover:bg-[#eef2f6] hover:text-[#0f1f33]'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" fill={isFeatured ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenFormulator(formula.id)}
                          className="rounded border border-transparent px-2 py-1 text-xs font-semibold text-[#0284c7] hover:border-[#0284c7]/30 hover:bg-[#e0f2fe]/50"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartSynthesis(formula.id)}
                          title="Ejecutar síntesis"
                          className="rounded p-1.5 text-[#059669] hover:bg-emerald-50"
                        >
                          <Atom className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
