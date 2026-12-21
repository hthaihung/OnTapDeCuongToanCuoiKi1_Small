import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { MathText } from '../MathText';

const PHASE_OPTIONS = [
  { label: '0', value: 0 },
  { label: 'π/6', value: Math.PI / 6 },
  { label: 'π/4', value: Math.PI / 4 },
  { label: 'π/3', value: Math.PI / 3 },
  { label: '-π/3', value: -Math.PI / 3 },
  { label: 'π/2', value: Math.PI / 2 },
];

const DOMAIN_OPTIONS = [
  { id: 'all', label: 'Toàn trục (0 → 2π)', start: 0, end: 2 * Math.PI },
  { id: 'pi6', label: '[0, π/6]', start: 0, end: Math.PI / 6 },
  { id: 'pi2', label: '[0, π/2]', start: 0, end: Math.PI / 2 },
  { id: 'sym', label: '[-π/3, π/3]', start: -Math.PI / 3, end: Math.PI / 3 },
];

export const TrigMinMaxVisualizer: React.FC = () => {
  // Default matches Section 11 spec: (-3, 2, pi/3, 5) with sin
  const [fn, setFn] = useState<'sin' | 'cos'>('sin');
  const [a, setA] = useState(-3);
  const [b, setB] = useState(2);
  const [cIdx, setCIdx] = useState(3); // pi/3
  const [d, setD] = useState(5);
  const [squared, setSquared] = useState(false);
  const [domainId, setDomainId] = useState('all');

  const c = PHASE_OPTIONS[cIdx].value;
  const cLabel = PHASE_OPTIONS[cIdx].label;
  const domain = DOMAIN_OPTIONS.find((x) => x.id === domainId) ?? DOMAIN_OPTIONS[0];

  const reset = () => {
    setFn('sin');
    setA(-3);
    setB(2);
    setCIdx(3);
    setD(5);
    setSquared(false);
    setDomainId('all');
  };

  const evalY = (x: number) => {
    const raw = fn === 'sin' ? Math.sin(b * x + c) : Math.cos(b * x + c);
    return a * (squared ? raw * raw : raw) + d;
  };

  const isConstant = a === 0 || b === 0;

  const stats = useMemo(() => {
    const samples = 400;
    const xStart = domainId === 'sym' ? -Math.PI / 2 : -0.4;
    const xEnd = domainId === 'sym' ? Math.PI : 2 * Math.PI + 0.2;
    const plotPts: { x: number; y: number; inDomain: boolean }[] = [];

    let dMin = Infinity;
    let dMax = -Infinity;
    let xAtMin = domain.start;
    let xAtMax = domain.start;

    for (let i = 0; i <= samples; i++) {
      const x = xStart + ((xEnd - xStart) * i) / samples;
      const y = evalY(x);
      const inDomain = domainId === 'all' ? true : x >= domain.start - 1e-6 && x <= domain.end + 1e-6;
      plotPts.push({ x, y, inDomain });
    }

    if (domainId === 'all' && !isConstant) {
      if (squared) {
        dMin = Math.min(d, a + d);
        dMax = Math.max(d, a + d);
      } else {
        dMin = d - Math.abs(a);
        dMax = d + Math.abs(a);
      }
    } else if (isConstant) {
      const v = evalY(domain.start);
      dMin = v;
      dMax = v;
    }

    // Locate concrete attainment points inside visible domain
    const scanN = 600;
    for (let i = 0; i <= scanN; i++) {
      const x = domain.start + ((domain.end - domain.start) * i) / scanN;
      const y = evalY(x);
      if (domainId !== 'all') {
        if (y < dMin) { dMin = y; xAtMin = x; }
        if (y > dMax) { dMax = y; xAtMax = x; }
      } else {
        if (Math.abs(y - dMin) < 0.04 && xAtMin === domain.start) xAtMin = x;
        if (Math.abs(y - dMax) < 0.04 && xAtMax === domain.start) xAtMax = x;
      }
    }
    if (domainId !== 'all') {
      dMin = Number(dMin.toFixed(3));
      dMax = Number(dMax.toFixed(3));
    }

    return { plotPts, xStart, xEnd, dMin, dMax, xAtMin, xAtMax };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fn, a, b, c, d, squared, domainId]);

  const W = 420;
  const H = 250;
  const padL = 36;
  const padR = 14;
  const padT = 18;
  const padB = 28;
  const yMinPlot = Math.min(-2, stats.dMin - 1.5, d - 1.5);
  const yMaxPlot = Math.max(2, stats.dMax + 1.5, d + 1.5);

  const sx = (x: number) => padL + ((x - stats.xStart) / (stats.xEnd - stats.xStart)) * (W - padL - padR);
  const sy = (y: number) => padT + ((yMaxPlot - y) / (yMaxPlot - yMinPlot)) * (H - padT - padB);

  const fullPath = stats.plotPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`)
    .join(' ');

  const domainPath = stats.plotPts
    .filter((p) => p.inDomain)
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`)
    .join(' ');

  const midlineY = squared ? d + a / 2 : d;
  const fnLatex = squared ? `\\${fn}^2` : `\\${fn}`;
  const argLatex =
    b === 0
      ? c === 0 ? '0' : cLabel.replace('π', '\\pi')
      : `${b === 1 ? '' : b}x${c === 0 ? '' : c > 0 ? `+${cLabel.replace('π', '\\pi')}` : cLabel.replace('π', '\\pi')}`;
  const formulaLatex = `y = ${a}${fnLatex}(${argLatex})${d >= 0 ? `+${d}` : d}`;

  return (
    <div className="viz-card">
      <div className="row-between">
        <div>
          <strong className="text-sm">Đồ thị GTLN & GTNN lượng giác</strong>
          <div className="text-xs muted">
            <MathText text={`$${formulaLatex}$`} />
          </div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={reset}>
          <RotateCcw size={14} /> Đặt lại
        </button>
      </div>

      <div className="viz-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Đồ thị hàm số lượng giác với đường giữa và hai cận">
          {/* Axes */}
          <line x1={padL} y1={sy(0)} x2={W - padR} y2={sy(0)} stroke="var(--border-strong)" strokeWidth={1.2} />
          <line x1={sx(0)} y1={padT} x2={sx(0)} y2={H - padB} stroke="var(--border-strong)" strokeWidth={1.2} />

          {/* Domain shading if restricted */}
          {domainId !== 'all' && (
            <rect
              x={sx(domain.start)}
              y={padT}
              width={Math.max(2, sx(domain.end) - sx(domain.start))}
              height={H - padT - padB}
              fill="var(--graph)"
              opacity={0.09}
            />
          )}

          {/* Midline */}
          {!isConstant && (
            <line
              x1={padL}
              y1={sy(midlineY)}
              x2={W - padR}
              y2={sy(midlineY)}
              stroke="var(--ink-subtle)"
              strokeDasharray="4 4"
              strokeWidth={1.2}
            />
          )}

          {/* Max & Min horizontal lines */}
          <line x1={padL} y1={sy(stats.dMax)} x2={W - padR} y2={sy(stats.dMax)} stroke="var(--accent)" strokeDasharray="5 3" strokeWidth={1.4} />
          <line x1={padL} y1={sy(stats.dMin)} x2={W - padR} y2={sy(stats.dMin)} stroke="var(--warn)" strokeDasharray="5 3" strokeWidth={1.4} />

          {/* Curve */}
          <path d={fullPath} fill="none" stroke="var(--graph)" strokeWidth={1.8} opacity={domainId === 'all' ? 1 : 0.25} />
          {domainId !== 'all' && (
            <path d={domainPath} fill="none" stroke="var(--graph)" strokeWidth={3} />
          )}

          {/* Attainment points */}
          {!isConstant && (
            <>
              <circle cx={sx(stats.xAtMax)} cy={sy(stats.dMax)} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={1.5} />
              <circle cx={sx(stats.xAtMin)} cy={sy(stats.dMin)} r={5} fill="var(--warn)" stroke="var(--surface)" strokeWidth={1.5} />
            </>
          )}

          {/* Labels */}
          <text x={4} y={sy(stats.dMax) + 4} fontSize="10.5" fontWeight="700" fill="var(--accent)">
            {stats.dMax.toFixed(1).replace('.0', '')}
          </text>
          <text x={4} y={sy(stats.dMin) + 4} fontSize="10.5" fontWeight="700" fill="var(--warn)">
            {stats.dMin.toFixed(1).replace('.0', '')}
          </text>
          <text x={sx(0) + 4} y={H - 8} fontSize="10" fill="var(--ink-subtle)">0</text>
          <text x={W - padR - 14} y={H - 8} fontSize="10" fill="var(--ink-subtle)">x</text>
          {domainId === 'all' && (
            <>
              <text x={sx(Math.PI) - 4} y={H - 8} fontSize="10" fill="var(--ink-subtle)">π</text>
              <text x={sx(2 * Math.PI) - 10} y={H - 8} fontSize="10" fill="var(--ink-subtle)">2π</text>
            </>
          )}
        </svg>
      </div>

      <div className="row-wrap">
        <div className="segmented">
          <button type="button" className={`seg-btn ${fn === 'sin' ? 'active' : ''}`} onClick={() => setFn('sin')}>sin</button>
          <button type="button" className={`seg-btn ${fn === 'cos' ? 'active' : ''}`} onClick={() => setFn('cos')}>cos</button>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setA((v) => -v)}>
          Đổi dấu a
        </button>
        <label className="row text-xs" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={squared} onChange={(e) => setSquared(e.target.checked)} />
          <span>Bình phương</span>
        </label>
      </div>

      <div className="viz-controls">
        <label className="slider-row">
          <span className="muted">a (biên)</span>
          <input type="range" min={-6} max={6} step={1} value={a} onChange={(e) => setA(Number(e.target.value))} />
          <strong className="tabular">{a}</strong>
        </label>
        <label className="slider-row">
          <span className="muted">b (tần số)</span>
          <input type="range" min={0} max={4} step={1} value={b} onChange={(e) => setB(Number(e.target.value))} />
          <strong className="tabular">{b}</strong>
        </label>
        <label className="slider-row">
          <span className="muted">c (pha)</span>
          <input type="range" min={0} max={PHASE_OPTIONS.length - 1} step={1} value={cIdx} onChange={(e) => setCIdx(Number(e.target.value))} />
          <strong className="tabular">{cLabel}</strong>
        </label>
        <label className="slider-row">
          <span className="muted">d (dịch)</span>
          <input type="range" min={-3} max={6} step={1} value={d} onChange={(e) => setD(Number(e.target.value))} />
          <strong className="tabular">{d}</strong>
        </label>
        <div className="row-between">
          <span className="text-xs muted">Giới hạn miền:</span>
          <select
            className="input input-sm"
            style={{ maxWidth: 180 }}
            value={domainId}
            onChange={(e) => setDomainId(e.target.value)}
            aria-label="Chọn miền giá trị của x"
          >
            {DOMAIN_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={`panel-muted text-sm stack-xs ${isConstant ? 'callout callout-warn' : ''}`}>
        {isConstant ? (
          <span>
            <strong>Hàm hằng số!</strong> Vì {b === 0 ? 'b = 0' : 'a = 0'}, đồ thị là đường thẳng nằm ngang{' '}
            <MathText text={`$y = ${stats.dMax.toFixed(2).replace(/\.00$/, '').replace('.', ',')}$`} />.
          </span>
        ) : (
          <>
            <div className="row-between">
              <span style={{ color: 'var(--warn)', fontWeight: 700 }}>
                min y = {stats.dMin.toFixed(2).replace(/\.00$/, '').replace('.', ',')}
              </span>
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
                max y = {stats.dMax.toFixed(2).replace(/\.00$/, '').replace('.', ',')}
              </span>
            </div>
            <p className="text-xs muted">
              <MathText
                text={
                  squared
                    ? `Hàm bình phương: $0 \\le \\${fn}^2 \\le 1$, so sánh $d = ${d}$ và $a + d = ${a + d}$.`
                    : a < 0
                    ? `Vì $a = ${a} < 0$, đạt GTLN khi $\\${fn} = -1$ và đạt GTNN khi $\\${fn} = 1$.`
                    : `Vì $a = ${a} > 0$, đạt GTLN khi $\\${fn} = 1$ và đạt GTNN khi $\\${fn} = -1$.`
                }
              />
            </p>
          </>
        )}
      </div>
    </div>
  );
};
