import React, { useMemo, useState } from 'react';
import { DissolutionPoint, PKPoint, SynthesisBatch } from '../types/lab';

interface KpiRingProps {
  percent: number;
  color: 'cobalt' | 'teal';
  direction?: 'up' | 'down';
}

export const KpiRing: React.FC<KpiRingProps> = ({ percent, color }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  const strokeColor = color === 'cobalt' ? '#0284c7' : '#059669';
  const trackColor = '#e6edf3';

  return (
    <div className="relative h-12 w-12 shrink-0">
      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth="3.5"
        />
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-semibold tabular-nums text-[#0f1f33]">
        {Math.round(clamped)}
      </div>
    </div>
  );
};

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length < 2) return '';
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

interface DualSplineChartProps {
  data: PKPoint[];
  height?: number;
  primaryLabel?: string;
  secondaryLabel?: string;
  idPrefix?: string;
}

export const DualSplineChart: React.FC<DualSplineChartProps> = ({
  data,
  height = 250,
  primaryLabel = 'Concentración (mg/L)',
  secondaryLabel = 'Biodisponibilidad (%)',
  idPrefix = 'pk',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const viewW = 720;
  const viewH = height;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = viewW - padL - padR;
  const plotH = viewH - padT - padB;

  const { maxVal, cCoords, bCoords, cPath, bPath, cArea, bArea } = useMemo(() => {
    const maxC = Math.max(40, ...data.map((d) => d.plasmaConcentration));
    const maxB = Math.max(100, ...data.map((d) => d.bioavailability));
    const top = Math.max(maxC * 1.18, maxB * 1.05);

    const stepX = data.length > 1 ? plotW / (data.length - 1) : plotW;
    const cc = data.map((d, i) => ({
      x: padL + i * stepX,
      y: padT + plotH - (d.plasmaConcentration / top) * plotH,
    }));
    const bc = data.map((d, i) => ({
      x: padL + i * stepX,
      y: padT + plotH - (d.bioavailability / top) * plotH,
    }));
    const cp = buildSmoothPath(cc);
    const bp = buildSmoothPath(bc);
    const baseline = padT + plotH;
    const ca =
      cc.length > 1
        ? `${cp} L ${cc[cc.length - 1].x.toFixed(1)} ${baseline} L ${cc[0].x.toFixed(1)} ${baseline} Z`
        : '';
    const ba =
      bc.length > 1
        ? `${bp} L ${bc[bc.length - 1].x.toFixed(1)} ${baseline} L ${bc[0].x.toFixed(1)} ${baseline} Z`
        : '';

    return { maxVal: top, cCoords: cc, bCoords: bc, cPath: cp, bPath: bp, cArea: ca, bArea: ba };
  }, [data, plotW, plotH]);

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null ? cCoords[hoverIdx]?.x : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="h-auto w-full overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="Gráfico de perfil farmacocinético"
      >
        <defs>
          <linearGradient id={`${idPrefix}-grad-cyan`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id={`${idPrefix}-grad-emerald`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Coordinate frame */}
        <rect
          x={padL}
          y={padT}
          width={plotW}
          height={plotH}
          fill="#fafcfe"
          stroke="#e2e8f0"
          strokeWidth="1"
        />

        {/* Horizontal & Vertical scientific gridlines */}
        {ticks.map((t) => {
          const y = padT + plotH - t * plotH;
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={viewW - padR}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray={t === 0 ? undefined : '2 3'}
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-[#64748b] font-mono text-[10px]"
              >
                {Math.round(t * maxVal)}
              </text>
            </g>
          );
        })}

        {cCoords.map((pt, i) => (
          <line
            key={`vx-${i}`}
            x1={pt.x}
            y1={padT}
            x2={pt.x}
            y2={padT + plotH}
            stroke="#eef2f6"
            strokeWidth="1"
          />
        ))}

        {/* Area fills */}
        {bArea && <path d={bArea} fill={`url(#${idPrefix}-grad-emerald)`} />}
        {cArea && <path d={cArea} fill={`url(#${idPrefix}-grad-cyan)`} />}

        {/* Analytical curves */}
        {bPath && (
          <path
            d={bPath}
            fill="none"
            stroke="#059669"
            strokeWidth="2"
            strokeDasharray="6 3"
            strokeLinecap="round"
          />
        )}
        {cPath && (
          <path
            d={cPath}
            fill="none"
            stroke="#0284c7"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        )}

        {/* Data vertex markers */}
        {data.map((d, i) => (
          <g key={`pt-${d.hour}`}>
            <circle cx={cCoords[i].x} cy={cCoords[i].y} r="2.5" fill="#0284c7" />
            <text
              x={cCoords[i].x}
              y={viewH - 10}
              textAnchor="middle"
              className="fill-[#64748b] font-mono text-[10px]"
            >
              {d.label}
            </text>
          </g>
        ))}

        {/* Crosshair */}
        {activeX !== null && hoverIdx !== null && (
          <g>
            <line
              x1={activeX}
              y1={padT}
              x2={activeX}
              y2={padT + plotH}
              stroke="#0f1f33"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.45"
            />
            <circle
              cx={cCoords[hoverIdx].x}
              cy={cCoords[hoverIdx].y}
              r="4.5"
              fill="#0284c7"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <circle
              cx={bCoords[hoverIdx].x}
              cy={bCoords[hoverIdx].y}
              r="4.5"
              fill="#059669"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        )}

        {data.map((d, i) => {
          const prevX = i === 0 ? padL : (cCoords[i - 1].x + cCoords[i].x) / 2;
          const nextX = i === data.length - 1 ? viewW - padR : (cCoords[i].x + cCoords[i + 1].x) / 2;
          return (
            <rect
              key={`hit-${d.hour}`}
              x={prevX}
              y={padT}
              width={Math.max(12, nextX - prevX)}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {activePoint && activeX !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded border border-[#0f1f33]/15 bg-[#0f1f33] px-3 py-2 font-mono text-[11px] text-white shadow-md"
          style={{
            left: activeX > viewW * 0.65 ? 'auto' : `calc(${(activeX / viewW) * 100}% + 10px)`,
            right: activeX > viewW * 0.65 ? `calc(${((viewW - activeX) / viewW) * 100}% + 10px)` : 'auto',
          }}
        >
          <div className="mb-1 border-b border-white/15 pb-1 text-[10px] text-slate-300">
            t = {activePoint.label}
          </div>
          <div className="flex items-center justify-between gap-4 tabular-nums text-[#38bdf8]">
            <span>{primaryLabel.split(' ')[0]}:</span>
            <span className="font-semibold">{activePoint.plasmaConcentration} mg/L</span>
          </div>
          <div className="flex items-center justify-between gap-4 tabular-nums text-emerald-400">
            <span>{secondaryLabel.split(' ')[0]}:</span>
            <span className="font-semibold">{activePoint.bioavailability}%</span>
          </div>
        </div>
      )}
    </div>
  );
};

interface DonutSegment {
  label: string;
  count: number;
  color: string;
}

interface DosageDonutChartProps {
  segments: DonutSegment[];
}

export const DosageDonutChart: React.FC<DosageDonutChartProps> = ({ segments }) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const total = Math.max(1, segments.reduce((acc, s) => acc + s.count, 0));
  const ringRadii = [56, 43, 30];

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-label="Distribución por forma farmacéutica">
          {segments.slice(0, 3).map((seg, idx) => {
            const r = ringRadii[idx];
            const circ = 2 * Math.PI * r;
            const ratio = Math.max(0.06, seg.count / total);
            const dashOffset = circ - ratio * circ;
            const isDim = hovered && hovered !== seg.label;

            return (
              <g
                key={seg.label}
                onMouseEnter={() => setHovered(seg.label)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer transition-opacity duration-150"
                style={{ opacity: isDim ? 0.35 : 1 }}
              >
                <circle
                  cx="70"
                  cy="70"
                  r={r}
                  fill="none"
                  stroke="#e6edf3"
                  strokeWidth="7.5"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="7.5"
                  strokeLinecap="butt"
                  strokeDasharray={circ}
                  strokeDashoffset={dashOffset}
                  style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              </g>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-base font-bold tabular-nums text-[#0f1f33]">
            {total}
          </span>
          <span className="font-mono text-[9px] text-[#64748b] uppercase">total</span>
        </div>
      </div>

      <div className="flex w-full flex-col gap-2 sm:max-w-[195px]">
        {segments.slice(0, 3).map((seg) => {
          const pct = Math.round((seg.count / total) * 100);
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHovered(seg.label)}
              onMouseLeave={() => setHovered(null)}
              className="flex cursor-pointer items-center justify-between gap-2 rounded border border-transparent px-2 py-1.5 transition-colors hover:border-[#d6dfe8] hover:bg-[#f7f9fb]"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <div className="text-xs font-medium text-[#334155]">{seg.label}</div>
              </div>
              <div className="font-mono text-[11px] font-semibold tabular-nums text-[#0f1f33]">
                {seg.count} ({pct}%)
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface StabilityBarChartProps {
  batches: SynthesisBatch[];
}

export const StabilityBarChart: React.FC<StabilityBarChartProps> = ({ batches }) => {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const recent = [...batches].slice(0, 7).reverse();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-[142px] items-end justify-between gap-2 border-b border-[#d6dfe8] px-1 pt-4">
        {recent.map((b) => {
          const purityH = Math.max(18, (b.purityAchieved - 80) * 4.5);
          const yieldH = Math.max(18, (b.yieldPercent - 80) * 4.5);
          const isHovered = hoverId === b.id;

          return (
            <div
              key={b.id}
              onMouseEnter={() => setHoverId(b.id)}
              onMouseLeave={() => setHoverId(null)}
              className="relative flex flex-1 flex-col items-center gap-1.5"
            >
              {isHovered && (
                <div className="pointer-events-none absolute -top-9 z-10 whitespace-nowrap rounded bg-[#0f1f33] px-2 py-1 font-mono text-[10px] tabular-nums text-white shadow">
                  <span className="text-[#38bdf8]">{b.purityAchieved}%</span>
                  {' / '}
                  <span className="text-emerald-400">{b.yieldPercent}%</span>
                </div>
              )}
              <div className="flex h-[112px] items-end gap-1">
                <div
                  className="w-2.5 rounded-t-[2px] bg-[#0284c7] transition-all duration-150"
                  style={{ height: `${Math.min(108, purityH)}px`, opacity: hoverId && !isHovered ? 0.45 : 1 }}
                />
                <div
                  className="w-2.5 rounded-t-[2px] bg-[#059669] transition-all duration-150"
                  style={{ height: `${Math.min(108, yieldH)}px`, opacity: hoverId && !isHovered ? 0.45 : 1 }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2 px-1">
        {recent.map((b) => (
          <span key={`lbl-${b.id}`} className="flex-1 truncate text-center font-mono text-[9px] text-[#64748b]">
            {b.formulaCode}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-center gap-5 text-[11px] text-[#556578]">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 bg-[#0284c7]" />
          <span>Pureza (%)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 bg-[#059669]" />
          <span>Rendimiento (%)</span>
        </div>
      </div>
    </div>
  );
};

interface DissolutionLineChartProps {
  data: DissolutionPoint[];
}

export const DissolutionLineChart: React.FC<DissolutionLineChartProps> = ({ data }) => {
  const viewW = 640;
  const viewH = 220;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = viewW - padL - padR;
  const plotH = viewH - padT - padB;

  const xScale = (min: number) => padL + (min / 120) * plotW;
  const yScale = (pct: number) => padT + plotH - (pct / 100) * plotH;

  const actualCoords = data.map((d) => ({ x: xScale(d.minute), y: yScale(d.percentDissolved) }));
  const targetCoords = data.map((d) => ({ x: xScale(d.minute), y: yScale(d.referenceTarget) }));

  return (
    <svg viewBox={`0 0 ${viewW} ${viewH}`} className="h-auto w-full" aria-label="Curva de disolución in-vitro">
      <rect x={padL} y={padT} width={plotW} height={plotH} fill="#fafcfe" stroke="#e2e8f0" />
      {[0, 25, 50, 75, 100].map((v) => {
        const y = yScale(v);
        return (
          <g key={v}>
            <line x1={padL} y1={y} x2={viewW - padR} y2={y} stroke="#e2e8f0" strokeDasharray={v === 0 ? undefined : '2 3'} />
            <text x={padL - 8} y={y + 3.5} textAnchor="end" className="fill-[#64748b] font-mono text-[10px]">
              {v}%
            </text>
          </g>
        );
      })}
      <path
        d={buildSmoothPath(targetCoords)}
        fill="none"
        stroke="#64748b"
        strokeWidth="1.8"
        strokeDasharray="5 4"
      />
      <path
        d={buildSmoothPath(actualCoords)}
        fill="none"
        stroke="#0284c7"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {data.map((d) => (
        <g key={d.minute}>
          <circle
            cx={xScale(d.minute)}
            cy={yScale(d.percentDissolved)}
            r="3.5"
            fill="#0284c7"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <text
            x={xScale(d.minute)}
            y={viewH - 10}
            textAnchor="middle"
            className="fill-[#64748b] font-mono text-[10px]"
          >
            {d.minute}m
          </text>
        </g>
      ))}
    </svg>
  );
};
