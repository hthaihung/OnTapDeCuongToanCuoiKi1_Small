import React, { useState } from 'react';
import { MathText } from '../MathText';

interface SequenceVisualizerProps {
  defaultMode?: 'csc' | 'csn';
}

export const SequenceVisualizer: React.FC<SequenceVisualizerProps> = ({ defaultMode = 'csc' }) => {
  const [mode, setMode] = useState<'csc' | 'csn'>(defaultMode);
  const [u1, setU1] = useState(defaultMode === 'csc' ? 3 : 3);
  const [step, setStep] = useState(defaultMode === 'csc' ? 4 : 2);
  const [n, setN] = useState(4);
  const [showSum, setShowSum] = useState(false);

  const count = 6;
  const terms = Array.from({ length: count }, (_, i) =>
    mode === 'csc' ? u1 + i * step : u1 * Math.pow(step, i)
  );
  const activeTerms = terms.slice(0, n);
  const un = activeTerms[n - 1];
  const sn = activeTerms.reduce((acc, v) => acc + v, 0);

  const W = 420;
  const H = showSum ? 235 : 175;
  const padX = 36;
  const gap = (W - padX * 2) / (count - 1);
  const baseY = showSum ? 132 : 108;

  const maxAbs = Math.max(1, ...terms.map((v) => Math.abs(v)));

  return (
    <div className="viz-card">
      <div className="row-between">
        <div>
          <strong className="text-sm">Minh họa {mode === 'csc' ? 'Cấp số cộng' : 'Cấp số nhân'}</strong>
          <p className="text-xs muted">
            <MathText text="Chọn $n$ để đếm số bước, bật tổng $S_n$ để phân biệt với $u_n$." />
          </p>
        </div>
        <div className="segmented" role="tablist">
          <button
            type="button"
            className={`seg-btn ${mode === 'csc' ? 'active' : ''}`}
            onClick={() => { setMode('csc'); setU1(3); setStep(4); setN(4); }}
          >
            CSC (+d)
          </button>
          <button
            type="button"
            className={`seg-btn ${mode === 'csn' ? 'active' : ''}`}
            onClick={() => { setMode('csn'); setU1(3); setStep(2); setN(4); }}
          >
            CSN (×q)
          </button>
        </div>
      </div>

      <div className="viz-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sơ đồ dãy số với các bước nhảy">
          {/* Cumulative bars when showSum */}
          {showSum &&
            terms.map((val, i) => {
              const cx = padX + i * gap;
              const isIn = i < n;
              const barH = Math.max(6, (Math.abs(val) / maxAbs) * 58);
              const y = val >= 0 ? baseY + 86 - barH : baseY + 86;
              return (
                <g key={`bar-${i}`}>
                  <rect
                    x={cx - 14}
                    y={Math.min(y, baseY + 86 - 4)}
                    width={28}
                    height={Math.max(4, barH)}
                    rx={4}
                    fill={isIn ? 'var(--accent)' : 'var(--border)'}
                    opacity={isIn ? 0.85 : 0.45}
                  />
                </g>
              );
            })}

          {/* Baseline */}
          <line x1={padX - 10} y1={baseY} x2={W - padX + 10} y2={baseY} stroke="var(--border-strong)" strokeWidth={1.5} />

          {/* Jump arrows */}
          {terms.slice(0, count - 1).map((_, i) => {
            const x1 = padX + i * gap;
            const x2 = padX + (i + 1) * gap;
            const mx = (x1 + x2) / 2;
            const active = i < n - 1;
            const label = mode === 'csc' ? `${step >= 0 ? '+' : ''}${step}` : `×${step}`;
            return (
              <g key={`arc-${i}`} opacity={active ? 1 : 0.25}>
                <path
                  d={`M ${x1 + 4} ${baseY - 14} Q ${mx} ${baseY - 58} ${x2 - 4} ${baseY - 14}`}
                  fill="none"
                  stroke="var(--graph)"
                  strokeWidth={active ? 2.2 : 1.4}
                  strokeDasharray={active ? undefined : '3 3'}
                />
                <polygon
                  points={`${x2 - 3},${baseY - 12} ${x2 - 11},${baseY - 16} ${x2 - 6},${baseY - 22}`}
                  fill="var(--graph)"
                />
                <text
                  x={mx}
                  y={baseY - 42}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--graph)"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {terms.map((val, i) => {
            const cx = padX + i * gap;
            const isActive = i < n;
            const isTarget = i === n - 1;
            return (
              <g key={`node-${i}`}>
                <circle
                  cx={cx}
                  cy={baseY}
                  r={isTarget ? 14 : 11}
                  fill={isTarget ? 'var(--accent)' : isActive ? 'var(--accent-soft)' : 'var(--surface)'}
                  stroke={isTarget ? 'var(--accent)' : isActive ? 'var(--accent)' : 'var(--border-strong)'}
                  strokeWidth={2}
                />
                <text
                  x={cx}
                  y={baseY + 4}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="700"
                  fill={isTarget ? 'var(--accent-ink)' : 'var(--ink)'}
                >
                  {Math.abs(val) > 999 ? `${val.toExponential(0)}` : val}
                </text>
                <text
                  x={cx}
                  y={baseY + 28}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isTarget ? '700' : '500'}
                  fill={isTarget ? 'var(--accent)' : 'var(--ink-subtle)'}
                >
                  u{i + 1}
                </text>
              </g>
            );
          })}

          {showSum && (
            <text x={padX} y={H - 8} fontSize="10.5" fill="var(--ink-muted)">
              Cột xanh: các số hạng được cộng vào tổng S{n}
            </text>
          )}
        </svg>
      </div>

      <div className="viz-controls">
        <label className="slider-row">
          <span className="muted">u₁</span>
          <input type="range" min={-4} max={10} step={1} value={u1} onChange={(e) => setU1(Number(e.target.value))} />
          <strong className="tabular">{u1}</strong>
        </label>
        <label className="slider-row">
          <span className="muted">{mode === 'csc' ? 'Công sai d' : 'Công bội q'}</span>
          <input
            type="range"
            min={mode === 'csc' ? -5 : -3}
            max={mode === 'csc' ? 6 : 3}
            step={1}
            value={step}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (mode === 'csn' && v === 0) return;
              setStep(v);
            }}
          />
          <strong className="tabular">{step}</strong>
        </label>
        <label className="slider-row">
          <span className="muted">Vị trí n</span>
          <input type="range" min={1} max={count} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} />
          <strong className="tabular">n = {n}</strong>
        </label>

        <div className="row-between">
          <label className="row text-sm" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={showSum} onChange={(e) => setShowSum(e.target.checked)} />
            <span><MathText text="Hiện tổng $S_n$" /></span>
          </label>
          <span className="text-xs muted tabular">
            Số bước nhảy: <strong>{n - 1}</strong>
          </span>
        </div>
      </div>

      <div className="panel-muted text-sm stack-xs">
        <MathText
          text={
            mode === 'csc'
              ? `$u_${n} = ${u1} + (${n - 1})\\cdot(${step}) = ${un}$`
              : `$u_${n} = ${u1}\\cdot(${step})^{${n - 1}} = ${un}$`
          }
        />
        {showSum && (
          <div style={{ color: 'var(--accent)', fontWeight: 600 }}>
            <MathText text={`Tổng $S_${n} = ${activeTerms.join(' + ')} = ${sn}$`} />
          </div>
        )}
      </div>
    </div>
  );
};
