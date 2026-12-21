import React, { useState } from 'react';
import { MathText } from '../MathText';

type PresetId = 'A' | 'B' | 'C';
type FocusSide = 'none' | 'left' | 'right' | 'point';

export const ContinuityVisualizer: React.FC = () => {
  const [preset, setPreset] = useState<PresetId>('A');
  const [focus, setFocus] = useState<FocusSide>('none');
  const [pointValA, setPointValA] = useState(-1); // Sample A: f(2) = -1 makes continuous
  const [paramM, setParamM] = useState(1); // Sample B: m=1 => f(3)=6 makes continuous
  const [pointValC, setPointValC] = useState(0); // Sample C: jump discontinuity

  const cfg =
    preset === 'A'
      ? {
          title: 'Mẫu A · Khử 0/0 tại x = 2',
          a: 2,
          xMin: 0,
          xMax: 4,
          yMin: -4,
          yMax: 8,
          leftFn: (x: number) => x - 3,
          rightFn: (x: number) => x - 3,
          LMinus: -1,
          LPlus: -1,
          fAtA: pointValA,
          formula: 'f(x)=\\dfrac{x^2-5x+6}{x-2}\\;(x\\ne2),\\;f(2)=' + pointValA,
        }
      : preset === 'B'
      ? {
          title: 'Mẫu B · Tham số m tại x = 3',
          a: 3,
          xMin: 1,
          xMax: 5,
          yMin: 0,
          yMax: 10,
          leftFn: (x: number) => x + 3,
          rightFn: (x: number) => x + 3,
          LMinus: 6,
          LPlus: 6,
          fAtA: 2 * paramM + 4,
          formula: 'f(x)=\\dfrac{x^2-9}{x-3}\\;(x\\ne3),\\;f(3)=2m+4=' + (2 * paramM + 4),
        }
      : {
          title: 'Mẫu C · Nhảy bậc tại x = 0',
          a: 0,
          xMin: -2,
          xMax: 2,
          yMin: -2.5,
          yMax: 5,
          leftFn: (x: number) => x,
          rightFn: (x: number) => x * x + 1,
          LMinus: 0,
          LPlus: 1,
          fAtA: pointValC,
          formula: 'f(x)=x\\;(x<0),\\;x^2+1\\;(x>0),\\;f(0)=' + pointValC,
        };

  const isContinuous =
    Math.abs(cfg.LMinus - cfg.LPlus) < 1e-6 && Math.abs(cfg.LMinus - cfg.fAtA) < 1e-6;
  const twoSidesEqual = Math.abs(cfg.LMinus - cfg.LPlus) < 1e-6;

  const W = 420;
  const H = 240;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const sx = (x: number) => padL + ((x - cfg.xMin) / (cfg.xMax - cfg.xMin)) * (W - padL - padR);
  const sy = (y: number) => padT + ((cfg.yMax - y) / (cfg.yMax - cfg.yMin)) * (H - padT - padB);

  const buildBranch = (from: number, to: number, fn: (x: number) => number) => {
    const pts: string[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const x = from + ((to - from) * i) / steps;
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(fn(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const leftPath = buildBranch(cfg.xMin, cfg.a - 0.03, cfg.leftFn);
  const rightPath = buildBranch(cfg.a + 0.03, cfg.xMax, cfg.rightFn);

  return (
    <div className="viz-card">
      <div className="row-between">
        <div>
          <strong className="text-sm">Đồ thị tính liên tục tại một điểm</strong>
          <p className="text-xs muted">Chấm rỗng = không thuộc nhánh, chấm đặc = giá trị tại điểm.</p>
        </div>
        <div className="segmented">
          {(['A', 'B', 'C'] as PresetId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={`seg-btn ${preset === id ? 'active' : ''}`}
              onClick={() => { setPreset(id); setFocus('none'); }}
            >
              Mẫu {id}
            </button>
          ))}
        </div>
      </div>

      <div className="text-xs muted math-scroll">
        <MathText text={`$${cfg.formula}$`} />
      </div>

      <div className="viz-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={cfg.title}>
          {/* Axes */}
          <line x1={padL} y1={sy(0)} x2={W - padR} y2={sy(0)} stroke="var(--border-strong)" strokeWidth={1.2} />
          <line x1={sx(cfg.a)} y1={padT} x2={sx(cfg.a)} y2={H - padB} stroke="var(--ink-subtle)" strokeDasharray="4 4" strokeWidth={1.1} />

          {/* Left branch */}
          <path
            d={leftPath}
            fill="none"
            stroke="var(--graph)"
            strokeWidth={focus === 'left' ? 4 : 2.3}
            opacity={focus === 'none' || focus === 'left' ? 1 : 0.3}
          />
          {/* Right branch */}
          <path
            d={rightPath}
            fill="none"
            stroke="var(--graph-secondary)"
            strokeWidth={focus === 'right' ? 4 : 2.3}
            opacity={focus === 'none' || focus === 'right' ? 1 : 0.3}
          />

          {/* Hollow limit circles */}
          <circle
            cx={sx(cfg.a)}
            cy={sy(cfg.LMinus)}
            r={focus === 'left' ? 7 : 5.5}
            fill="var(--surface)"
            stroke="var(--graph)"
            strokeWidth={2.5}
          />
          {!twoSidesEqual && (
            <circle
              cx={sx(cfg.a)}
              cy={sy(cfg.LPlus)}
              r={focus === 'right' ? 7 : 5.5}
              fill="var(--surface)"
              stroke="var(--graph-secondary)"
              strokeWidth={2.5}
            />
          )}

          {/* Solid value dot at x = a */}
          <circle
            cx={sx(cfg.a)}
            cy={sy(cfg.fAtA)}
            r={focus === 'point' ? 7.5 : 5.5}
            fill={isContinuous ? 'var(--ok)' : 'var(--warn)'}
            stroke="var(--surface)"
            strokeWidth={1.5}
          />

          <text x={sx(cfg.a) + 6} y={H - 8} fontSize="10.5" fontWeight="700" fill="var(--ink)">
            a = {cfg.a}
          </text>
          <text x={6} y={sy(cfg.LMinus) + 4} fontSize="10" fill="var(--graph)">
            L⁻={cfg.LMinus}
          </text>
          {!twoSidesEqual && (
            <text x={6} y={sy(cfg.LPlus) + 4} fontSize="10" fill="var(--graph-secondary)">
              L⁺={cfg.LPlus}
            </text>
          )}
        </svg>
      </div>

      <div className="row-wrap">
        <button
          type="button"
          className={`btn btn-sm ${focus === 'left' ? 'btn-graph' : 'btn-secondary'}`}
          onClick={() => setFocus(focus === 'left' ? 'none' : 'left')}
        >
          Từ trái
        </button>
        <button
          type="button"
          className={`btn btn-sm ${focus === 'right' ? 'btn-graph' : 'btn-secondary'}`}
          onClick={() => setFocus(focus === 'right' ? 'none' : 'right')}
        >
          Từ phải
        </button>
        <button
          type="button"
          className={`btn btn-sm ${focus === 'point' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setFocus(focus === 'point' ? 'none' : 'point')}
        >
          Tại điểm
        </button>
      </div>

      <div className="viz-controls">
        {preset === 'A' && (
          <label className="slider-row">
            <span className="muted">f(2)</span>
            <input type="range" min={-3} max={7} step={1} value={pointValA} onChange={(e) => setPointValA(Number(e.target.value))} />
            <strong className="tabular">{pointValA}</strong>
          </label>
        )}
        {preset === 'B' && (
          <label className="slider-row">
            <span className="muted">Tham số m</span>
            <input type="range" min={-2} max={3} step={0.5} value={paramM} onChange={(e) => setParamM(Number(e.target.value))} />
            <strong className="tabular">{paramM}</strong>
          </label>
        )}
        {preset === 'C' && (
          <label className="slider-row">
            <span className="muted">f(0)</span>
            <input type="range" min={-2} max={3} step={0.5} value={pointValC} onChange={(e) => setPointValC(Number(e.target.value))} />
            <strong className="tabular">{pointValC}</strong>
          </label>
        )}
      </div>

      {/* Numeric proximity table */}
      <div className="lesson-table-wrap">
        <table className="lesson-table text-xs tabular">
          <thead>
            <tr>
              <th>x</th>
              <th className="num">{(cfg.a - 0.1).toFixed(1)}</th>
              <th className="num">{(cfg.a - 0.01).toFixed(2)}</th>
              <th className="num">{cfg.a}</th>
              <th className="num">{(cfg.a + 0.01).toFixed(2)}</th>
              <th className="num">{(cfg.a + 0.1).toFixed(1)}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>f(x)</td>
              <td className="num">{cfg.leftFn(cfg.a - 0.1).toFixed(2)}</td>
              <td className="num">{cfg.leftFn(cfg.a - 0.01).toFixed(2)}</td>
              <td className="num"><strong>{cfg.fAtA}</strong></td>
              <td className="num">{cfg.rightFn(cfg.a + 0.01).toFixed(2)}</td>
              <td className="num">{cfg.rightFn(cfg.a + 0.1).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className={`callout text-sm ${isContinuous ? '' : 'callout-warn'}`}>
        {isContinuous ? (
          <span>
            <strong>Liên tục tại x = {cfg.a}:</strong> <MathText text={`$L_- = L_+ = f(${cfg.a}) = ${cfg.fAtA}$`} />.
          </span>
        ) : !twoSidesEqual ? (
          <span>
            <strong>Gián đoạn (lệch hai phía):</strong> <MathText text={`$L_- = ${cfg.LMinus} \\ne L_+ = ${cfg.LPlus}$`} />. Dù đổi <MathText text={`$f(${cfg.a})$`} /> vẫn không thể sửa được!
          </span>
        ) : (
          <span>
            <strong>Gián đoạn:</strong> <MathText text={`$\\lim_{x\\to ${cfg.a}} f(x) = ${cfg.LMinus} \\ne f(${cfg.a}) = ${cfg.fAtA}$`} />.
            {preset === 'B' ? ' Hãy kéo m = 1 để liên tục.' : ' Hãy kéo f(2) = -1 để liên tục.'}
          </span>
        )}
      </div>
    </div>
  );
};
