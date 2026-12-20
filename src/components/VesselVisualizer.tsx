import React from 'react';
import { DosageForm, ReleaseProfile } from '../types/lab';

interface VesselVisualizerProps {
  dosageForm: DosageForm;
  releaseProfile: ReleaseProfile;
  liquidColorHex: string;
  totalMassMg: number;
  targetPh: number;
  temperatureC: number;
  rpm: number;
  isAgitating?: boolean;
  label?: string;
}

export const VesselVisualizer: React.FC<VesselVisualizerProps> = ({
  dosageForm,
  releaseProfile,
  liquidColorHex,
  totalMassMg,
  targetPh,
  temperatureC,
  rpm,
  isAgitating = false,
  label,
}) => {
  const isSolid = dosageForm === 'Cápsula' || dosageForm === 'Comprimido';
  const fillPct = Math.max(18, Math.min(84, (totalMassMg / 950) * 76));
  const waveSpeed = Math.max(1.2, 5.2 - rpm / 180);

  const cornerMarks = (
    <>
      <span className="pointer-events-none absolute top-2 left-2 h-3 w-3 border-t border-l border-[#38bdf8]/45" />
      <span className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t border-r border-[#38bdf8]/45" />
      <span className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b border-l border-[#38bdf8]/45" />
      <span className="pointer-events-none absolute bottom-2 right-2 h-3 w-3 border-b border-r border-[#38bdf8]/45" />
    </>
  );

  if (isSolid) {
    return (
      <div className="lab-dark-grid relative flex h-[228px] flex-col items-center justify-center overflow-hidden rounded border border-[#1e334d] px-4 py-4">
        {cornerMarks}

        {/* Top optical HUD coordinates */}
        <div className="absolute top-2.5 left-6 right-6 flex items-center justify-between font-mono text-[10px] text-slate-300/80">
          <span>{label || dosageForm}</span>
          <span>LIB: {releaseProfile.toUpperCase()}</span>
        </div>

        <svg
          viewBox="0 0 280 140"
          className="relative z-10 h-36 w-full max-w-[260px]"
          aria-label={`Representación técnica de ${dosageForm}`}
        >
          <defs>
            <linearGradient id="capGradLeft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
            <linearGradient id="capGradRight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={liquidColorHex} stopOpacity="0.92" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="capHighlight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Measurement crosshair guides */}
          <line x1="20" y1="70" x2="260" y2="70" stroke="#38bdf8" strokeWidth="0.6" strokeDasharray="3 4" opacity="0.3" />
          <line x1="140" y1="15" x2="140" y2="125" stroke="#38bdf8" strokeWidth="0.6" strokeDasharray="3 4" opacity="0.3" />

          {dosageForm === 'Cápsula' ? (
            <g transform={isAgitating ? 'translate(0, -2)' : undefined}>
              {releaseProfile !== 'Inmediata' && (
                <rect
                  x="44"
                  y="30"
                  width="192"
                  height="80"
                  rx="40"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                  opacity="0.7"
                />
              )}
              <path
                d="M 92 38 L 140 38 L 140 102 L 92 102 A 32 32 0 0 1 92 38 Z"
                fill="url(#capGradLeft)"
              />
              <path
                d="M 140 38 L 188 38 A 32 32 0 0 1 188 102 L 140 102 Z"
                fill="url(#capGradRight)"
              />
              <circle cx="156" cy="58" r="3.8" fill="#ffffff" opacity="0.72" />
              <circle cx="171" cy="70" r="3.2" fill="#ffffff" opacity="0.62" />
              <circle cx="159" cy="82" r="4.2" fill="#ffffff" opacity="0.74" />
              <circle cx="182" cy="62" r="2.8" fill="#ffffff" opacity="0.65" />
              <circle cx="186" cy="80" r="3.2" fill="#ffffff" opacity="0.58" />
              <circle cx="198" cy="69" r="2.8" fill="#ffffff" opacity="0.62" />
              <rect x="137" y="38" width="6" height="64" fill="#ffffff" opacity="0.28" />
              <rect x="68" y="45" width="144" height="14" rx="7" fill="url(#capHighlight)" />
            </g>
          ) : (
            <g>
              {releaseProfile !== 'Inmediata' && (
                <ellipse
                  cx="140"
                  cy="70"
                  rx="78"
                  ry="40"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                  opacity="0.7"
                />
              )}
              <rect x="74" y="60" width="132" height="36" rx="18" fill="#0284c7" opacity="0.35" />
              <rect x="74" y="46" width="132" height="38" rx="19" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
              <rect x="82" y="52" width="116" height="26" rx="13" fill={liquidColorHex} opacity="0.32" />
              <line x1="140" y1="50" x2="140" y2="80" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}
        </svg>

        <div className="relative z-10 flex items-center gap-4 font-mono text-[11px] tabular-nums text-slate-300">
          <span className="text-[#38bdf8]">pH {targetPh.toFixed(1)}</span>
          <span aria-hidden="true" className="text-slate-600">|</span>
          <span>{temperatureC.toFixed(1)} °C</span>
          <span aria-hidden="true" className="text-slate-600">|</span>
          <span className="text-emerald-400">{totalMassMg.toFixed(0)} mg</span>
        </div>
      </div>
    );
  }

  const fluidTopY = 128 - (fillPct / 100) * 96;

  return (
    <div className="lab-dark-grid relative flex h-[228px] flex-col items-center justify-center overflow-hidden rounded border border-[#1e334d] px-4 py-4">
      {cornerMarks}

      <div className="absolute top-2.5 left-6 right-6 flex items-center justify-between font-mono text-[10px] text-slate-300/80">
        <span>{label || dosageForm}</span>
        <span>{rpm} RPM</span>
      </div>

      <svg
        viewBox="0 0 260 150"
        className="relative z-10 h-36 w-full max-w-[240px]"
        aria-label={`Recipiente de análisis para ${dosageForm}`}
      >
        <defs>
          <clipPath id="beakerClip">
            <path d="M 86 20 L 174 20 L 174 114 A 14 14 0 0 1 160 128 L 100 128 A 14 14 0 0 1 86 114 Z" />
          </clipPath>
          <linearGradient id="fluidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.72" />
            <stop offset="100%" stopColor={liquidColorHex} stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <path
          d="M 80 18 L 180 18 L 174 22 L 174 114 A 14 14 0 0 1 160 128 L 100 128 A 14 14 0 0 1 86 114 L 86 22 Z"
          fill="#0b1626"
          fillOpacity="0.78"
          stroke="#64748b"
          strokeWidth="1.6"
        />

        <g clipPath="url(#beakerClip)">
          <rect
            x="80"
            y={fluidTopY}
            width="100"
            height="120"
            fill="url(#fluidGrad)"
            style={{ transition: 'y 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          <g
            transform={`translate(0, ${fluidTopY - 6})`}
            style={{ transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            <path
              className={isAgitating || rpm > 250 ? 'vessel-wave' : ''}
              style={{ animationDuration: `${waveSpeed}s` }}
              d="M 0 6 Q 25 0, 50 6 T 100 6 T 150 6 T 200 6 T 250 6 T 300 6 V 20 H 0 Z"
              fill="#38bdf8"
              fillOpacity="0.45"
            />
          </g>
          <rect
            x="116"
            y="119"
            width="28"
            height="4"
            rx="2"
            fill="#e2e8f0"
            opacity={isAgitating ? 0.95 : 0.65}
          />
          {(isAgitating || rpm >= 280) && (
            <>
              <circle className="vessel-bubble" cx="110" cy="118" r="2.6" fill="#e0f2fe" style={{ animationDelay: '0s' }} />
              <circle className="vessel-bubble" cx="136" cy="120" r="2" fill="#e0f2fe" style={{ animationDelay: '0.8s' }} />
              <circle className="vessel-bubble" cx="152" cy="117" r="3" fill="#e0f2fe" style={{ animationDelay: '1.5s' }} />
              <circle className="vessel-bubble" cx="122" cy="122" r="1.8" fill="#e0f2fe" style={{ animationDelay: '2.1s' }} />
            </>
          )}
        </g>

        {[38, 58, 78, 98].map((y, idx) => (
          <g key={y}>
            <line x1="90" y1={y} x2="103" y2={y} stroke="#94a3b8" strokeWidth="1" opacity="0.7" />
            <text x="108" y={y + 3} className="fill-[#cbd5e1] font-mono text-[7px]" opacity="0.8">
              {(4 - idx) * 250} mL
            </text>
          </g>
        ))}

        <line x1="165" y1="28" x2="165" y2="112" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.25" />
      </svg>

      <div className="relative z-10 flex items-center gap-4 font-mono text-[11px] tabular-nums text-slate-300">
        <span className="text-[#38bdf8]">pH {targetPh.toFixed(1)}</span>
        <span aria-hidden="true" className="text-slate-600">|</span>
        <span>{temperatureC.toFixed(1)} °C</span>
        <span aria-hidden="true" className="text-slate-600">|</span>
        <span className="text-emerald-400">{totalMassMg.toFixed(0)} mg</span>
      </div>
    </div>
  );
};
