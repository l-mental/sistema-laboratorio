import React, { useMemo } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { SynthesisBatch } from '../types/lab';
import { StabilityBarChart } from '../components/Charts';

interface StabilityViewProps {
  batches: SynthesisBatch[];
}

export const StabilityView: React.FC<StabilityViewProps> = ({ batches }) => {
  const stats = useMemo(() => {
    if (batches.length === 0) {
      return { avgPurity: 0, avgYield: 0, avgPh: 0, conformed: 0 };
    }
    const avgPurity = batches.reduce((a, b) => a + b.purityAchieved, 0) / batches.length;
    const avgYield = batches.reduce((a, b) => a + b.yieldPercent, 0) / batches.length;
    const avgPh = batches.reduce((a, b) => a + b.finalPh, 0) / batches.length;
    const conformed = batches.filter((b) => b.status === 'Conforme').length;
    return {
      avgPurity: avgPurity.toFixed(1),
      avgYield: avgYield.toFixed(1),
      avgPh: avgPh.toFixed(2),
      conformed,
    };
  }, [batches]);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0f1f33]">
          Estabilidad y Control de pH
        </h1>
        <p className="mt-1 text-sm text-[#6c7587]">
          Registro histórico de lotes sintetizados, pureza analítica lograda y desviaciones térmicas o de pH.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lab-card p-5">
          <div className="text-xs font-medium text-[#8a92a6]">Pureza media histórica</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0284c7]">
            {stats.avgPurity}%
          </div>
        </div>
        <div className="lab-card p-5">
          <div className="text-xs font-medium text-[#8a92a6]">Rendimiento promedio</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#059669]">
            {stats.avgYield}%
          </div>
        </div>
        <div className="lab-card p-5">
          <div className="text-xs font-medium text-[#8a92a6]">pH medio de lotes</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0f1f33]">
            {stats.avgPh}
          </div>
        </div>
        <div className="lab-card p-5">
          <div className="text-xs font-medium text-[#8a92a6]">Lotes conformes</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#15803d]">
            {stats.conformed} / {batches.length}
          </div>
        </div>
      </div>

      <div className="lab-card p-6">
        <h2 className="mb-3 text-base font-bold text-[#0f1f33]">
          Comparativa de Pureza y Rendimiento
        </h2>
        <StabilityBarChart batches={batches} />
      </div>

      <div className="lab-card overflow-hidden">
        <div className="border-b border-[#e2e8f0] px-6 py-4">
          <h2 className="text-base font-bold text-[#0f1f33]">
            Bitácora de Lotes Sintetizados ({batches.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-xs font-semibold text-[#8a92a6]">
                <th className="px-6 py-3.5">Código de lote</th>
                <th className="px-4 py-3.5">Fórmula</th>
                <th className="px-4 py-3.5 text-right">Unidades</th>
                <th className="px-4 py-3.5 text-right">Pureza</th>
                <th className="px-4 py-3.5 text-right">Rend.</th>
                <th className="px-4 py-3.5 text-right">pH final</th>
                <th className="px-4 py-3.5">Dictamen</th>
                <th className="px-6 py-3.5 text-right">Fecha</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0]">
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-[#f8faff]">
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#0284c7]">
                    {b.batchCode}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-[#0f1f33]">{b.formulaName}</div>
                    <div className="text-xs text-[#8a92a6]">{b.notes}</div>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0f1f33]">
                    {b.units}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[#0f1f33]">
                    {b.purityAchieved}%
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#059669]">
                    {b.yieldPercent}%
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0f1f33]">
                    {b.finalPh}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        b.status === 'Conforme'
                          ? 'text-[#15803d]'
                          : b.status === 'Observación'
                          ? 'text-[#b45309]'
                          : 'text-[#dc2626]'
                      }`}
                    >
                      {b.status === 'Conforme' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      {b.status}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs text-[#8a92a6]">
                    {b.date}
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
