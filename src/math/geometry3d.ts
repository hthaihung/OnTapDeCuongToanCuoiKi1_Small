// Exact 3D vector math, triangle/geometry validation, and distinct scene definitions.
// Note: Bài 1.21 uses parallelogram base D=(1,3,0), M on SA.
//       Đề A Câu 21 uses rectangle base D=(0,3,0), M on SC.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Point2 {
  x: number;
  y: number;
  depth: number;
}

export const vAdd = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const vSub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const vScale = (a: Vec3, s: number): Vec3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
export const vLerp = (a: Vec3, b: Vec3, t: number): Vec3 => vAdd(vScale(a, 1 - t), vScale(b, t));
export const vMid = (a: Vec3, b: Vec3): Vec3 => vLerp(a, b, 0.5);
export const vCentroid = (a: Vec3, b: Vec3, c: Vec3): Vec3 => ({
  x: (a.x + b.x + c.x) / 3,
  y: (a.y + b.y + c.y) / 3,
  z: (a.z + b.z + c.z) / 3,
});
export const vDot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const vCross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
export const vLen = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);

/** BUG-02: Strict triangle inequality validator (rejects degenerate and impossible triangles). */
export function isValidTriangle(a: number, b: number, c: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) return false;
  if (a <= 0 || b <= 0 || c <= 0) return false;
  return a + b > c && a + c > b && b + c > a;
}

/** Check whether two non-zero 3D vectors are parallel (||a x b|| / (||a|| ||b||) < eps). */
export function areVectorsParallel(a: Vec3, b: Vec3, eps = 1e-9): boolean {
  const la = vLen(a);
  const lb = vLen(b);
  if (la < eps || lb < eps) return false;
  return vLen(vCross(a, b)) / (la * lb) < eps;
}

/** Compute signed distance from point P to plane (A, B, C). Returns null if A, B, C are collinear. */
export function pointToPlaneDistance(p: Vec3, a: Vec3, b: Vec3, c: Vec3): number | null {
  const normal = vCross(vSub(b, a), vSub(c, a));
  const ln = vLen(normal);
  if (ln < 1e-9) return null;
  return Math.abs(vDot(vSub(p, a), normal)) / ln;
}

export interface Camera3D {
  yaw: number;
  pitch: number;
  scale: number;
  cx: number;
  cy: number;
  center: Vec3;
}

export function projectPoint(p: Vec3, cam: Camera3D): Point2 {
  const rel = vSub(p, cam.center);
  const cosY = Math.cos(cam.yaw);
  const sinY = Math.sin(cam.yaw);
  const x1 = rel.x * cosY - rel.y * sinY;
  const y1 = rel.x * sinY + rel.y * cosY;
  const z1 = rel.z;
  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  const screenX = x1;
  const screenY = y1 * sinP - z1 * cosP;
  const depth = y1 * cosP + z1 * sinP;
  return {
    x: cam.cx + screenX * cam.scale,
    y: cam.cy + screenY * cam.scale,
    depth,
  };
}

export interface EdgeDef {
  from: string;
  to: string;
  hidden?: boolean;
  group?: 'base' | 'diag' | 'aux' | 'pairA' | 'pairB' | 'danger';
  strokeWidth?: number;
}

export interface FaceDef {
  points: string[];
  fill?: string;
  opacity?: number;
}

export interface Scene3DData {
  id: string;
  title: string;
  subtitle: string;
  points: Record<string, Vec3>;
  edges: EdgeDef[];
  faces?: FaceDef[];
  center: Vec3;
  defaultYaw: number;
  defaultPitch: number;
  scale: number;
  caption: string;
  parallelCheck?: string;
}

export type ProofState = 'given' | 'partA' | 'partB';

export function buildScene121(state: ProofState): Scene3DData {
  const A: Vec3 = { x: 0, y: 0, z: 0 };
  const B: Vec3 = { x: 4, y: 0, z: 0 };
  const D: Vec3 = { x: 1, y: 3, z: 0 };
  const C: Vec3 = vSub(vAdd(B, D), A); // (5, 3, 0)
  const S: Vec3 = { x: 1, y: 1, z: 4 };
  const O: Vec3 = vMid(A, C);
  const M: Vec3 = vMid(S, A);
  const N: Vec3 = vMid(S, D);

  const edges: EdgeDef[] = [
    { from: 'A', to: 'B', group: 'base' },
    { from: 'B', to: 'C', group: 'base' },
    { from: 'C', to: 'D', group: 'base', hidden: true },
    { from: 'D', to: 'A', group: 'base', hidden: true },
    { from: 'S', to: 'A', group: 'base' },
    { from: 'S', to: 'B', group: 'base' },
    { from: 'S', to: 'C', group: 'base' },
    { from: 'S', to: 'D', group: 'base', hidden: true },
    { from: 'A', to: 'C', group: 'diag', hidden: true },
    { from: 'B', to: 'D', group: 'diag', hidden: true },
    { from: 'M', to: 'N', group: 'aux' },
    { from: 'O', to: 'M', group: 'aux', hidden: true },
    { from: 'O', to: 'N', group: 'aux', hidden: true },
  ];

  let faces: FaceDef[] = [];
  let caption = 'Hình chóp S.ABCD đáy hình bình hành tâm O. M, N là trung điểm SA, SD.';

  if (state === 'partA') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'A', to: 'D', group: 'pairA', strokeWidth: 3.2 });
    faces = [{ points: ['A', 'B', 'C', 'D'], fill: 'var(--graph)', opacity: 0.1 }];
    caption = 'Ý a: MN là đường trung bình tam giác SAD ⇒ MN ∥ AD. Do AD ⊂ (ABCD) và M ∉ (ABCD) nên MN ∥ (ABCD).';
  } else if (state === 'partB') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'C', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'O', to: 'N', group: 'pairB', strokeWidth: 3.2 });
    edges.push({ from: 'S', to: 'B', group: 'pairB', strokeWidth: 3.2 });
    faces = [
      { points: ['O', 'M', 'N'], fill: 'var(--accent)', opacity: 0.16 },
      { points: ['S', 'B', 'C'], fill: 'var(--graph)', opacity: 0.13 },
    ];
    caption = 'Ý b: MN ∥ AD ∥ BC (xanh đậm) và ON ∥ SB (cam) trong tam giác SBD. Hai cặp đường cắt nhau ⇒ (OMN) ∥ (SBC).';
  }

  return {
    id: 'scene_1_21',
    title: 'Bài 1.21 · Hình chóp đáy hình bình hành',
    subtitle: 'M, N lần lượt là trung điểm SA, SD',
    points: { A, B, C, D, S, O, M, N },
    edges,
    faces,
    center: { x: 2.3, y: 1.4, z: 1.4 },
    defaultYaw: 0.42,
    defaultPitch: 0.46,
    scale: 52,
    caption,
  };
}

export function buildSceneExamA21(state: ProofState): Scene3DData {
  const A: Vec3 = { x: 0, y: 0, z: 0 };
  const B: Vec3 = { x: 4, y: 0, z: 0 };
  const D: Vec3 = { x: 0, y: 3, z: 0 };
  const C: Vec3 = { x: 4, y: 3, z: 0 };
  const S: Vec3 = { x: 1, y: 1, z: 4 };
  const O: Vec3 = vMid(A, C);
  const M: Vec3 = vMid(S, C);
  const N: Vec3 = vMid(S, D);

  const edges: EdgeDef[] = [
    { from: 'A', to: 'B', group: 'base' },
    { from: 'B', to: 'C', group: 'base' },
    { from: 'C', to: 'D', group: 'base', hidden: true },
    { from: 'D', to: 'A', group: 'base', hidden: true },
    { from: 'S', to: 'A', group: 'base' },
    { from: 'S', to: 'B', group: 'base' },
    { from: 'S', to: 'C', group: 'base' },
    { from: 'S', to: 'D', group: 'base', hidden: true },
    { from: 'A', to: 'C', group: 'diag', hidden: true },
    { from: 'B', to: 'D', group: 'diag', hidden: true },
    { from: 'M', to: 'N', group: 'aux' },
    { from: 'O', to: 'M', group: 'aux', hidden: true },
    { from: 'O', to: 'N', group: 'aux', hidden: true },
  ];

  let faces: FaceDef[] = [];
  let caption = 'Đề A · Câu 21: Hình chóp S.ABCD đáy chữ nhật tâm O. M, N là trung điểm SC, SD.';

  if (state === 'partA') {
    edges.push({ from: 'O', to: 'M', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'S', to: 'A', group: 'pairA', strokeWidth: 3.2 });
    faces = [{ points: ['S', 'A', 'D'], fill: 'var(--graph)', opacity: 0.13 }];
    caption = 'Ý a: O, M là trung điểm AC, SC ⇒ OM ∥ SA. Do SA ⊂ (SAD) và O ∉ (SAD) nên OM ∥ (SAD).';
  } else if (state === 'partB') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'A', to: 'B', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'O', to: 'M', group: 'pairB', strokeWidth: 3.2 });
    edges.push({ from: 'S', to: 'A', group: 'pairB', strokeWidth: 3.2 });
    faces = [
      { points: ['O', 'M', 'N'], fill: 'var(--accent)', opacity: 0.16 },
      { points: ['S', 'A', 'B'], fill: 'var(--graph)', opacity: 0.13 },
    ];
    caption = 'Ý b: MN ∥ CD ∥ AB (xanh đậm) và OM ∥ SA (cam). Hai đường OM, MN cắt nhau tại M ⇒ (OMN) ∥ (SAB).';
  }

  return {
    id: 'scene_examA_21',
    title: 'Đề A · Câu 21 · Đáy hình chữ nhật',
    subtitle: 'M, N lần lượt là trung điểm SC, SD (khác bài 1.21)',
    points: { A, B, C, D, S, O, M, N },
    edges,
    faces,
    center: { x: 2, y: 1.5, z: 1.4 },
    defaultYaw: 0.45,
    defaultPitch: 0.45,
    scale: 52,
    caption,
  };
}

export function buildSceneTetraRatio(t: number, mismatchTrap = false): Scene3DData {
  const A: Vec3 = { x: 1.5, y: 1.2, z: 4.1 };
  const B: Vec3 = { x: 0, y: 0, z: 0 };
  const C: Vec3 = { x: 4.2, y: 0.4, z: 0 };
  const D: Vec3 = { x: 1.6, y: 3.4, z: 0 };

  const t1 = t;
  const t2 = mismatchTrap ? Math.min(0.85, t === 1 / 3 ? 2 / 3 : 1 / 3) : t;
  const M = vLerp(A, B, t1);
  const N = vLerp(A, C, t2);
  const P = vLerp(A, D, t1);

  const isParallel = Math.abs(t1 - t2) < 1e-6;

  const edges: EdgeDef[] = [
    { from: 'B', to: 'C', group: 'base' },
    { from: 'C', to: 'D', group: 'base', hidden: true },
    { from: 'D', to: 'B', group: 'base', hidden: true },
    { from: 'A', to: 'B', group: 'base' },
    { from: 'A', to: 'C', group: 'base' },
    { from: 'A', to: 'D', group: 'base', hidden: true },
    { from: 'M', to: 'P', group: 'pairB', strokeWidth: 2.8 },
    { from: 'B', to: 'D', group: 'pairB', strokeWidth: 2.5, hidden: true },
    { from: 'M', to: 'N', group: isParallel ? 'pairA' : 'danger', strokeWidth: 3 },
    { from: 'B', to: 'C', group: isParallel ? 'pairA' : 'base', strokeWidth: isParallel ? 3 : 1.6 },
    { from: 'N', to: 'P', group: isParallel ? 'aux' : 'danger', strokeWidth: 2.2 },
  ];

  const faces: FaceDef[] = [
    { points: ['M', 'N', 'P'], fill: isParallel ? 'var(--accent)' : 'var(--warn)', opacity: 0.18 },
    { points: ['B', 'C', 'D'], fill: 'var(--graph)', opacity: 0.08 },
  ];

  const fmtT = (val: number) =>
    Math.abs(val - 0.5) < 0.01 ? '1/2' : Math.abs(val - 1 / 3) < 0.01 ? '1/3' : '2/3';

  return {
    id: 'scene_tetra_ratio',
    title: 'Tứ diện ABCD · Thales đảo theo tỉ lệ t',
    subtitle: isParallel
      ? `AM/AB = AN/AC = AP/AD = ${fmtT(t1)}`
      : `Lệch tỉ lệ: AM/AB = ${fmtT(t1)} nhưng AN/AC = ${fmtT(t2)}`,
    points: { A, B, C, D, M, N, P },
    edges,
    faces,
    center: { x: 1.9, y: 1.3, z: 1.5 },
    defaultYaw: 0.4,
    defaultPitch: 0.42,
    scale: 52,
    caption: isParallel
      ? `Cả ba tỉ số đo từ đỉnh A đều bằng ${fmtT(t1)} ⇒ MN ∥ BC, MP ∥ BD ⇒ (MNP) ∥ (BCD).`
      : `Bẫy kiểu bài 8.21: tỉ số đo từ A không bằng nhau (${fmtT(t1)} ≠ ${fmtT(t2)}), nên MN KHÔNG song song BC và (MNP) không song song (BCD).`,
  };
}
