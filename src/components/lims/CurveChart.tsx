import React, { useMemo, useRef, useState } from 'react';

/**
 * A machine curve (e.g. the CCS stress-strain curve): one line, the peak marked and labelled,
 * a crosshair with the exact values under the pointer, and the numbers as a table on request.
 */
export interface MachineCurve {
  x_label: string;
  y_label: string;
  points: [number, number][];
  peak?: [number, number];
}

const W = 640;
const H = 300;
const M = { top: 20, right: 24, bottom: 44, left: 56 };
const LINE = '#D75D36';

/** Round ticks from 0 up to at least `max`, so the whole curve always fits. */
function niceTicks(max: number, count = 5): { ticks: number[]; decimals: number } {
  if (!(max > 0)) return { ticks: [0, 1], decimals: 0 };
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const factor = [1, 2, 2.5, 5, 10].find((f) => f * mag >= raw) || 10;
  const step = factor * mag;
  const top = Math.ceil(max / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let i = 0; i * step <= top + step * 1e-6; i++) ticks.push(Number((i * step).toFixed(10)));
  const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) + (factor === 2.5 ? 1 : 0);
  return { ticks, decimals };
}

const fmt = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2));

export const CurveChart: React.FC<{ curve: MachineCurve; title?: string }> = ({ curve, title }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const { pts, xTicks, yTicks, xDec, yDec, sx, sy, peakIdx } = useMemo(() => {
    const p = curve.points;
    const xMin = Math.min(0, ...p.map((q) => q[0]));
    const xMax = Math.max(...p.map((q) => q[0]));
    const yMax = Math.max(...p.map((q) => q[1]));
    const { ticks: xt, decimals: xd } = niceTicks(xMax - xMin);
    const { ticks: yt, decimals: yd } = niceTicks(yMax * 1.08); // a little headroom for the peak label
    const xTop = xMin + xt[xt.length - 1];
    const yTop = yt[yt.length - 1] || 1;
    const scaleX = (v: number) => M.left + ((v - xMin) / (xTop - xMin || 1)) * (W - M.left - M.right);
    const scaleY = (v: number) => H - M.bottom - (v / yTop) * (H - M.top - M.bottom);
    let pk = 0;
    p.forEach((q, i) => { if (q[1] > p[pk][1]) pk = i; });
    return { pts: p, xTicks: xt.map((t) => t + xMin), yTicks: yt, xDec: xd, yDec: yd, sx: scaleX, sy: scaleY, peakIdx: pk };
  }, [curve]);

  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join('');
  const peak = pts[peakIdx];

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box) return;
    const x = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    pts.forEach((p, i) => { if (Math.abs(sx(p[0]) - x) < Math.abs(sx(pts[best][0]) - x)) best = i; });
    setHover(best);
  };

  const h = hover !== null ? pts[hover] : null;
  const tipLeft = h ? Math.min(Math.max(sx(h[0]) / W, 0.12), 0.82) * 100 : 0;

  return (
    <figure className="space-y-2">
      {title && <figcaption className="text-sm font-semibold text-slate-900">{title}</figcaption>}
      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto touch-none select-none"
          role="img"
          aria-label={`${curve.y_label} against ${curve.x_label}. Peak ${fmt(peak[1])} at ${fmt(peak[0])}.`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} stroke="#E2E8F0" strokeWidth={1} />
              <text x={M.left - 8} y={sy(t)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="#64748B">{t.toFixed(yDec)}</text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={`x${t}`} x={sx(t)} y={H - M.bottom + 16} textAnchor="middle" fontSize={11} fill="#64748B">{t.toFixed(xDec)}</text>
          ))}
          <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} stroke="#94A3B8" strokeWidth={1} />
          <text x={(M.left + W - M.right) / 2} y={H - 6} textAnchor="middle" fontSize={12} fill="#334155">{curve.x_label}</text>
          <text x={14} y={(M.top + H - M.bottom) / 2} textAnchor="middle" fontSize={12} fill="#334155"
            transform={`rotate(-90 14 ${(M.top + H - M.bottom) / 2})`}>{curve.y_label}</text>

          <path d={path} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          <circle cx={sx(peak[0])} cy={sy(peak[1])} r={5} fill={LINE} stroke="#FFFFFF" strokeWidth={2} />
          <text x={sx(peak[0]) > W - 140 ? sx(peak[0]) - 9 : sx(peak[0]) + 9} y={sy(peak[1]) - 8}
            textAnchor={sx(peak[0]) > W - 140 ? 'end' : 'start'} fontSize={12} fontWeight={600} fill="#0F172A">
            Peak {fmt(peak[1])}
          </text>

          {h && (
            <g pointerEvents="none">
              <line x1={sx(h[0])} x2={sx(h[0])} y1={M.top} y2={H - M.bottom} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={sx(h[0])} cy={sy(h[1])} r={4.5} fill={LINE} stroke="#FFFFFF" strokeWidth={2} />
            </g>
          )}
          {/* generous hit area */}
          <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} fill="transparent" />
        </svg>
        {h && (
          <div
            className="absolute top-1 -translate-x-1/2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 shadow-md text-xs text-slate-700 pointer-events-none whitespace-nowrap"
            style={{ left: `${tipLeft}%` }}
          >
            <div><span className="text-slate-500">{curve.x_label}:</span> <span className="font-mono font-semibold text-slate-900">{fmt(h[0])}</span></div>
            <div><span className="text-slate-500">{curve.y_label}:</span> <span className="font-mono font-semibold text-slate-900">{fmt(h[1])}</span></div>
          </div>
        )}
      </div>
      <button type="button" onClick={() => setShowTable((v) => !v)} className="text-xs font-semibold text-slate-600 underline hover:text-slate-900">
        {showTable ? 'Hide the numbers' : `Show the numbers (${pts.length} points)`}
      </button>
      {showTable && (
        <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-500">
              <tr><th className="py-1.5 px-3 text-left font-semibold">{curve.x_label}</th><th className="py-1.5 px-3 text-left font-semibold">{curve.y_label}</th></tr>
            </thead>
            <tbody className="font-mono text-slate-800">
              {pts.map((p, i) => (
                <tr key={i} className={i === peakIdx ? 'bg-orange-50 font-semibold' : ''}>
                  <td className="py-1 px-3">{p[0]}</td><td className="py-1 px-3">{p[1]}{i === peakIdx ? ' (peak)' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
};
