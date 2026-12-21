import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw, ZoomIn, ZoomOut, Eye, EyeOff } from 'lucide-react';
import { GeometryTemplateId } from '../../types';
import {
  Camera3D,
  ProofState,
  buildScene121,
  buildSceneExamA21,
  buildSceneTetraRatio,
  projectPoint,
} from '../../math/geometry3d';
import { GEOMETRY_TEMPLATE_MAP } from '../../math/geometryTemplates';

interface Geometry3DVisualizerProps {
  defaultScene?: 'scene_1_21' | 'scene_examA_21' | 'scene_tetra_ratio';
  templateId?: GeometryTemplateId;
  allowSceneSwitch?: boolean;
  examMode?: boolean;
}

const RATIO_OPTIONS = [
  { label: '1/2', value: 0.5 },
  { label: '1/3', value: 1 / 3 },
  { label: '2/3', value: 2 / 3 },
];

export const Geometry3DVisualizer: React.FC<Geometry3DVisualizerProps> = ({
  defaultScene = 'scene_1_21',
  templateId,
  allowSceneSwitch = true,
  examMode = false,
}) => {
  const [sceneId, setSceneId] = useState(defaultScene);
  const [proofState, setProofState] = useState<ProofState>(examMode ? 'given' : 'partA');
  const [tetraRatio, setTetraRatio] = useState(0.5);
  const [mismatchTrap, setMismatchTrap] = useState(false);

  const effectiveProofState: ProofState = examMode ? 'given' : proofState;

  const scene = useMemo(() => {
    if (templateId && GEOMETRY_TEMPLATE_MAP[templateId]) {
      return GEOMETRY_TEMPLATE_MAP[templateId].buildScene(effectiveProofState);
    }
    if (sceneId === 'scene_examA_21') return buildSceneExamA21(effectiveProofState);
    if (sceneId === 'scene_tetra_ratio') return buildSceneTetraRatio(tetraRatio, mismatchTrap);
    return buildScene121(effectiveProofState);
  }, [templateId, sceneId, effectiveProofState, tetraRatio, mismatchTrap]);

  const [yaw, setYaw] = useState(scene.defaultYaw);
  const [pitch, setPitch] = useState(scene.defaultPitch);
  const [zoom, setZoom] = useState(1);
  const [showAux, setShowAux] = useState(!examMode);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const resetView = () => {
    setYaw(scene.defaultYaw);
    setPitch(scene.defaultPitch);
    setZoom(1);
  };

  const W = 420;
  const H = 330;
  const cam: Camera3D = {
    yaw,
    pitch,
    scale: scene.scale * 0.84 * zoom,
    cx: W / 2,
    cy: H / 2 + 16,
    center: scene.center,
  };

  const proj = useMemo(() => {
    const map: Record<string, { x: number; y: number; depth: number }> = {};
    for (const [k, v] of Object.entries(scene.points)) {
      map[k] = projectPoint(v, cam);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, yaw, pitch, zoom]);

  const centroid2 = useMemo(() => {
    const vals = Object.values(proj);
    const mx = vals.reduce((s, p) => s + p.x, 0) / vals.length;
    const my = vals.reduce((s, p) => s + p.y, 0) / vals.length;
    return { x: mx, y: my };
  }, [proj]);

  const getEdgeColor = (group?: string) => {
    if (group === 'pairA') return 'var(--accent)';
    if (group === 'pairB') return 'var(--warn)';
    if (group === 'danger') return 'var(--err)';
    if (group === 'diag') return 'var(--ink-subtle)';
    if (group === 'aux') return 'var(--graph)';
    return 'var(--ink)';
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    dragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setYaw(dragRef.current.yaw + dx * 0.01);
    setPitch(Math.max(0.08, Math.min(1.25, dragRef.current.pitch + dy * 0.008)));
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="viz-card">
      <div className="row-between">
        <div>
          <strong className="text-sm">{scene.title}</strong>
          <p className="text-xs muted">{scene.subtitle}</p>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))} aria-label="Thu nhỏ hình 3D" title="Thu nhỏ">
            <ZoomOut size={14} />
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setZoom((z) => Math.min(1.65, Number((z + 0.15).toFixed(2))))} aria-label="Phóng to hình 3D" title="Phóng to">
            <ZoomIn size={14} />
          </button>
          {!examMode && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAux((v) => !v)} title="Ẩn hoặc hiện đường phụ">
              {showAux ? <Eye size={14} /> : <EyeOff size={14} />} Đường phụ
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={resetView}>
            <RotateCcw size={14} /> Khôi phục góc nhìn
          </button>
        </div>
      </div>

      {allowSceneSwitch && (
        <div className="segmented" role="tablist" aria-label="Chọn hình minh họa 3D">
          <button
            type="button"
            className={`seg-btn ${sceneId === 'scene_1_21' ? 'active' : ''}`}
            onClick={() => setSceneId('scene_1_21')}
          >
            Bài 1.21
          </button>
          <button
            type="button"
            className={`seg-btn ${sceneId === 'scene_examA_21' ? 'active' : ''}`}
            onClick={() => setSceneId('scene_examA_21')}
          >
            Đề A · 21
          </button>
          <button
            type="button"
            className={`seg-btn ${sceneId === 'scene_tetra_ratio' ? 'active' : ''}`}
            onClick={() => setSceneId('scene_tetra_ratio')}
          >
            Tỉ lệ Thales
          </button>
        </div>
      )}

      <div className="viz-svg-wrap">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ cursor: 'grab' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          role="img"
          aria-label={`${scene.title}. Kéo để xoay góc nhìn 3D`}
        >
          {/* Faces */}
          {scene.faces?.map((f, i) => {
            const pts = f.points.map((name) => `${proj[name].x.toFixed(1)},${proj[name].y.toFixed(1)}`).join(' ');
            return (
              <polygon
                key={`face-${i}`}
                points={pts}
                fill={f.fill ?? 'var(--graph)'}
                opacity={f.opacity ?? 0.12}
              />
            );
          })}

          {/* Edges */}
          {scene.edges.filter((e) => showAux || (e.group !== 'aux' && e.group !== 'diag')).map((e, i) => {
            const p1 = proj[e.from];
            const p2 = proj[e.to];
            const isHighlight = e.group === 'pairA' || e.group === 'pairB' || e.group === 'danger';
            return (
              <line
                key={`edge-${i}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={getEdgeColor(e.group)}
                strokeWidth={e.strokeWidth ?? (e.group === 'diag' ? 1.1 : 1.7)}
                strokeDasharray={e.hidden ? '5 4' : undefined}
                opacity={isHighlight ? 1 : e.group === 'diag' ? 0.55 : 0.9}
                strokeLinecap="round"
              />
            );
          })}

          {/* Vertices & non-overlapping labels */}
          {Object.entries(proj).map(([name, pt]) => {
            const dx = pt.x - centroid2.x;
            const dy = pt.y - centroid2.y;
            const len = Math.hypot(dx, dy) || 1;
            const offset = name === 'O' ? 13 : 16;
            const lx = pt.x + (dx / len) * offset;
            const ly = pt.y + (dy / len) * offset + 4;
            const isAux = name === 'M' || name === 'N' || name === 'P' || name === 'O';
            return (
              <g key={`v-${name}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isAux ? 3.8 : 3.2}
                  fill={isAux ? 'var(--accent)' : 'var(--ink)'}
                  stroke="var(--surface)"
                  strokeWidth={1.3}
                />
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="var(--ink)"
                  style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3.5 }}
                >
                  {name}
                </text>
              </g>
            );
          })}

          <text x={10} y={H - 8} fontSize="10" fill="var(--ink-subtle)">
            Kéo hình để xoay 3D · Nét đứt là cạnh khuất
          </text>
        </svg>
      </div>

      {!examMode && sceneId !== 'scene_tetra_ratio' ? (
        <div className="segmented" role="group" aria-label="Trạng thái chứng minh">
          <button type="button" className={`seg-btn ${effectiveProofState === 'given' ? 'active' : ''}`} onClick={() => setProofState('given')}>
            Giả thiết
          </button>
          <button type="button" className={`seg-btn ${effectiveProofState === 'partA' ? 'active' : ''}`} onClick={() => setProofState('partA')}>
            Ý a (đường ∥ mặt)
          </button>
          <button type="button" className={`seg-btn ${effectiveProofState === 'partB' ? 'active' : ''}`} onClick={() => setProofState('partB')}>
            Ý b (mặt ∥ mặt)
          </button>
        </div>
      ) : !examMode ? (
        <div className="row-between">
          <div className="segmented">
            {RATIO_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                className={`seg-btn ${Math.abs(tetraRatio - opt.value) < 0.01 ? 'active' : ''}`}
                onClick={() => setTetraRatio(opt.value)}
              >
                t = {opt.label}
              </button>
            ))}
          </div>
          <label className="row text-xs" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={mismatchTrap} onChange={(e) => setMismatchTrap(e.target.checked)} />
            <span>Bẫy lệch tỉ lệ (8.21)</span>
          </label>
        </div>
      ) : null}

      <div className={`callout text-sm ${sceneId === 'scene_tetra_ratio' && mismatchTrap ? 'callout-warn' : ''}`}>
        {scene.caption}
      </div>
    </div>
  );
};
