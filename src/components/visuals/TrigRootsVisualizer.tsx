import React, { useMemo, useState } from 'react';
import { formatPiInline, formatPiLatex, rat, toFloat } from '../../math/rational';
import { TrigFn, solveTrigRoots } from '../../math/trigRoots';
import { MathText } from '../MathText';

export const TrigRootsVisualizer: React.FC = () => {
  const [fn, setFn] = useState<TrigFn>('sin');
  const [k, setK] = useState(2);
  const [rightBound, setRightBound] = useState(3);
  const [leftClosed, setLeftClosed] = useState(true);
  const [rightClosed, setRightClosed] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const sol = useMemo(
    () =>
      solveTrigRoots({
        fn,
        k,
        phase: rat(0),
        value: '0',
        left: rat(0),
        right: rat(rightBound),
        leftClosed,
        rightClosed,
      }),
    [fn, k, rightBound, leftClosed, rightClosed]
  );

  // Unit circle coordinates
  const cx = 86;
  const cy = 84;
  const R = 56;

  // Number line coordinates
  const lx1 = 180;
  const lx2 = 400;
  const ly = 84;
  const sx = (piMult: number) => lx1 + (piMult / rightBound) * (lx2 - lx1);

  return (
    <div className="viz-card">
      <div className="row-between">
        <div>
          <strong className="text-sm">Đếm nghiệm trên đường tròn & trục số</strong>
          <div className="text-xs muted">
            <MathText text={`$${sol.equationLatex}$ trên $${sol.intervalLatex}$`} />
          </div>
        </div>
        <span className="badge badge-matrix tabular">{sol.count} nghiệm</span>
      </div>

      <div className="viz-svg-wrap">
        <svg viewBox="0 0 420 175" role="img" aria-label="Đường tròn lượng giác và trục số đếm nghiệm">
          {/* Unit Circle */}
          <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--border-strong)" strokeWidth={1.6} />
          <line x1={cx - R - 14} y1={cy} x2={cx + R + 14} y2={cy} stroke="var(--border-strong)" strokeWidth={1} />
          <line x1={cx} y1={cy - R - 14} x2={cx} y2={cy + R + 14} stroke="var(--border-strong)" strokeWidth={1} />
          <text x={cx} y={160} textAnchor="middle" fontSize="10.5" fill="var(--ink-subtle)">Đường tròn lượng giác</text>

          {sol.allRoots.map((r, i) => {
            const ang = toFloat(r) * Math.PI;
            const px = cx + R * Math.cos(ang);
            const py = cy - R * Math.sin(ang);
            const active = selectedIdx === i;
            return (
              <circle
                key={`uc-${i}`}
                cx={px}
                cy={py}
                r={active ? 6.5 : 4.2}
                fill={active ? 'var(--warn)' : 'var(--graph)'}
                stroke="var(--surface)"
                strokeWidth={1.4}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedIdx(active ? null : i)}
              />
            );
          })}

          {/* Number Line */}
          <line x1={lx1 - 10} y1={ly} x2={lx2 + 12} y2={ly} stroke="var(--border-strong)" strokeWidth={1.5} />
          <line x1={lx1} y1={ly} x2={lx2} y2={ly} stroke="var(--accent)" strokeWidth={3} opacity={0.5} />

          {/* Interval endpoints (solid = closed, hollow = open) */}
          <circle cx={lx1} cy={ly} r={6} fill={leftClosed ? 'var(--accent)' : 'var(--surface)'} stroke="var(--accent)" strokeWidth={2} />
          <circle cx={lx2} cy={ly} r={6} fill={rightClosed ? 'var(--accent)' : 'var(--surface)'} stroke="var(--accent)" strokeWidth={2} />
          <text x={lx1} y={ly + 24} textAnchor="middle" fontSize="10.5" fill="var(--ink-muted)">0</text>
          <text x={lx2} y={ly + 24} textAnchor="middle" fontSize="10.5" fill="var(--ink-muted)">{rightBound}π</text>
          <text x={(lx1 + lx2) / 2} y={160} textAnchor="middle" fontSize="10.5" fill="var(--ink-subtle)">
            Trục số · đầu đặc lấy, đầu rỗng bỏ
          </text>

          {/* Roots on number line */}
          {sol.allRoots.map((r, i) => {
            const x = sx(toFloat(r));
            const active = selectedIdx === i;
            return (
              <g key={`nl-${i}`} style={{ cursor: 'pointer' }} onClick={() => setSelectedIdx(active ? null : i)}>
                <circle
                  cx={x}
                  cy={ly}
                  r={active ? 6.5 : 4.5}
                  fill={active ? 'var(--warn)' : 'var(--graph)'}
                  stroke="var(--surface)"
                  strokeWidth={1.4}
                />
                {active && (
                  <text x={x} y={ly - 16} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--warn)">
                    {formatPiInline(r).replace('\\pi', 'π')}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Quick Presets from Section 6 */}
      <div className="row-wrap">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => { setFn('sin'); setK(2); setRightBound(3); setLeftClosed(true); setRightClosed(true); setSelectedIdx(null); }}
        >
          sin 2x = 0 trên [0, 3π] (7)
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => { setFn('sin'); setK(2); setRightBound(3); setLeftClosed(false); setRightClosed(false); setSelectedIdx(null); }}
        >
          (0, 3π) (5)
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => { setFn('sin'); setK(3); setRightBound(2); setLeftClosed(true); setRightClosed(false); setSelectedIdx(null); }}
        >
          Đề A · 15 (6)
        </button>
      </div>

      <div className="row-wrap text-sm">
        <div className="segmented">
          <button type="button" className={`seg-btn ${fn === 'sin' ? 'active' : ''}`} onClick={() => setFn('sin')}>sin</button>
          <button type="button" className={`seg-btn ${fn === 'cos' ? 'active' : ''}`} onClick={() => setFn('cos')}>cos</button>
        </div>
        <div className="segmented">
          {[1, 2, 3].map((v) => (
            <button key={v} type="button" className={`seg-btn ${k === v ? 'active' : ''}`} onClick={() => setK(v)}>
              {v === 1 ? 'x' : `${v}x`}
            </button>
          ))}
        </div>
        <label className="row text-xs" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={leftClosed} onChange={(e) => setLeftClosed(e.target.checked)} />
          <span>Lấy đầu 0</span>
        </label>
        <label className="row text-xs" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={rightClosed} onChange={(e) => setRightClosed(e.target.checked)} />
          <span>Lấy đầu {rightBound}π</span>
        </label>
      </div>

      <div className="panel-muted text-xs stack-xs">
        <div className="row-wrap">
          {sol.allRoots.map((r, i) => (
            <button
              key={i}
              type="button"
              className={`seg-btn ${selectedIdx === i ? 'active' : ''}`}
              style={{ border: '1px solid var(--border-strong)' }}
              onClick={() => setSelectedIdx(selectedIdx === i ? null : i)}
            >
              <MathText text={`$${formatPiLatex(r)}$`} />
            </button>
          ))}
        </div>
        {sol.steps.map((s, i) => (
          <div key={i} className="muted"><MathText text={s} /></div>
        ))}
      </div>
    </div>
  );
};
