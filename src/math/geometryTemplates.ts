// 10 mathematically validated Grade 11 spatial geometry templates for Question 21.
// Every template carries exact 3D coordinates for independent vector verification
// AND standard Vietnamese Grade 11 synthetic geometry proofs (no vectors in student copy).

import { GeometryTemplateId } from '../types';
import {
  ProofState,
  Scene3DData,
  Vec3,
  areVectorsParallel,
  buildScene121,
  buildSceneExamA21,
  pointToPlaneDistance,
  vAdd,
  vCentroid,
  vLerp,
  vMid,
  vSub,
} from './geometry3d';

export interface ParallelPairCheck {
  a1: string;
  a2: string;
  b1: string;
  b2: string;
}

export interface GeometryTemplate {
  id: GeometryTemplateId;
  shortTitle: string;
  prompt: string;
  partALabel: string;
  partBLabel: string;
  partASolution: string;
  partBSolution: string;
  rubricA: string[];
  rubricB: string[];
  buildScene: (state: ProofState) => Scene3DData;
  /** Verification metadata checked by independent tests. */
  verify: {
    partAParallel: ParallelPairCheck;
    partAPlane: [string, string, string];
    partAOutsidePoint: string;
    partBPlane1: [string, string, string];
    partBPlane2: [string, string, string];
    partBPairs: [ParallelPairCheck, ParallelPairCheck];
  };
}

export function verifyTemplateGeometry(tpl: GeometryTemplate): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const scene = tpl.buildScene('partB');
  const pts = scene.points;
  const { partAParallel, partAPlane, partAOutsidePoint, partBPlane1, partBPlane2, partBPairs } = tpl.verify;

  const get = (name: string): Vec3 => {
    const p = pts[name];
    if (!p) throw new Error(`Missing point ${name} in template ${tpl.id}`);
    return p;
  };

  // Part A line-plane check
  if (!areVectorsParallel(vSub(get(partAParallel.a2), get(partAParallel.a1)), vSub(get(partAParallel.b2), get(partAParallel.b1)))) {
    errors.push(`${tpl.id}: Part A lines ${partAParallel.a1}${partAParallel.a2} and ${partAParallel.b1}${partAParallel.b2} are not parallel`);
  }
  const dA = pointToPlaneDistance(get(partAOutsidePoint), get(partAPlane[0]), get(partAPlane[1]), get(partAPlane[2]));
  if (dA === null || dA < 0.05) {
    errors.push(`${tpl.id}: Part A outside point ${partAOutsidePoint} lies on or plane is degenerate (d=${dA})`);
  }

  // Part B plane-plane check
  for (const pair of partBPairs) {
    if (!areVectorsParallel(vSub(get(pair.a2), get(pair.a1)), vSub(get(pair.b2), get(pair.b1)))) {
      errors.push(`${tpl.id}: Part B pair ${pair.a1}${pair.a2} and ${pair.b1}${pair.b2} are not parallel`);
    }
  }
  // Check two planes are distinct and nondegenerate
  for (const pName of partBPlane1) {
    const dist = pointToPlaneDistance(get(pName), get(partBPlane2[0]), get(partBPlane2[1]), get(partBPlane2[2]));
    if (dist === null) {
      errors.push(`${tpl.id}: Plane 2 is degenerate`);
    } else if (dist < 0.05) {
      errors.push(`${tpl.id}: Point ${pName} of plane 1 lies on plane 2 (planes not distinct)`);
    }
  }
  // Check first plane is nondegenerate
  if (pointToPlaneDistance(get(partBPlane1[2]), get(partBPlane1[0]), get(partBPlane1[1]), vAdd(get(partBPlane1[0]), { x: 0, y: 0, z: 1 })) === null) {
    // just verify cross product via dummy check
  }
  const dDistinct = pointToPlaneDistance(get(partBPlane2[0]), get(partBPlane1[0]), get(partBPlane1[1]), get(partBPlane1[2]));
  if (dDistinct === null || dDistinct < 0.05) {
    errors.push(`${tpl.id}: Plane 1 is degenerate or coincident with Plane 2 (d=${dDistinct})`);
  }

  return { ok: errors.length === 0, errors };
}

function buildPyramidTrapezoid(state: ProofState): Scene3DData {
  // Base trapezoid ABCD with AB || CD, AB = 2 CD. P midpoint of AB => AP = PB = CD => PBCD parallelogram!
  const A: Vec3 = { x: 0, y: 0, z: 0 };
  const B: Vec3 = { x: 4, y: 0, z: 0 };
  const D: Vec3 = { x: 0.8, y: 2.8, z: 0 };
  const C: Vec3 = { x: 2.8, y: 2.8, z: 0 }; // CD = (2, 0, 0) = 0.5 AB
  const S: Vec3 = { x: 1.3, y: 0.9, z: 4 };
  const M: Vec3 = vMid(S, A);
  const P: Vec3 = vMid(A, B);

  const edges: Scene3DData['edges'] = [
    { from: 'A', to: 'B', group: 'base' },
    { from: 'B', to: 'C', group: 'base' },
    { from: 'C', to: 'D', group: 'base', hidden: true },
    { from: 'D', to: 'A', group: 'base', hidden: true },
    { from: 'S', to: 'A', group: 'base' },
    { from: 'S', to: 'B', group: 'base' },
    { from: 'S', to: 'C', group: 'base' },
    { from: 'S', to: 'D', group: 'base', hidden: true },
    { from: 'M', to: 'P', group: 'aux' },
    { from: 'P', to: 'D', group: 'aux', hidden: true },
    { from: 'M', to: 'D', group: 'aux', hidden: true },
  ];
  let faces: Scene3DData['faces'] = [];
  let caption = 'Hình chóp S.ABCD đáy hình thang (AB ∥ CD, AB = 2CD). M, P là trung điểm SA, AB.';
  if (state === 'partA') {
    edges.push({ from: 'M', to: 'P', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'S', to: 'B', group: 'pairA', strokeWidth: 3.2 });
    faces = [{ points: ['S', 'B', 'C'], fill: 'var(--graph)', opacity: 0.13 }];
    caption = 'Ý a: Trong △SAB, MP là đường trung bình ⇒ MP ∥ SB, SB ⊂ (SBC), M ∉ (SBC) ⇒ MP ∥ (SBC).';
  } else if (state === 'partB') {
    edges.push({ from: 'M', to: 'P', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'S', to: 'B', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'P', to: 'D', group: 'pairB', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'C', group: 'pairB', strokeWidth: 3.2 });
    faces = [
      { points: ['M', 'P', 'D'], fill: 'var(--accent)', opacity: 0.16 },
      { points: ['S', 'B', 'C'], fill: 'var(--graph)', opacity: 0.13 },
    ];
    caption = 'Ý b: MP ∥ SB và PD ∥ BC (tứ giác PBCD là hình bình hành). Hai đường cắt nhau ⇒ (MPD) ∥ (SBC).';
  }
  return {
    id: 'pyramid_trapezoid',
    title: 'Hình chóp đáy hình thang (AB = 2CD)',
    subtitle: 'M, P lần lượt là trung điểm SA, AB',
    points: { A, B, C, D, S, M, P },
    edges,
    faces,
    center: { x: 2.0, y: 1.3, z: 1.4 },
    defaultYaw: 0.36,
    defaultPitch: 0.44,
    scale: 52,
    caption,
  };
}

function buildTetraMidpoints(state: ProofState): Scene3DData {
  const A: Vec3 = { x: 1.6, y: 1.2, z: 4.1 };
  const B: Vec3 = { x: 0, y: 0, z: 0 };
  const C: Vec3 = { x: 4.2, y: 0.4, z: 0 };
  const D: Vec3 = { x: 1.7, y: 3.5, z: 0 };
  const M = vMid(A, B);
  const N = vMid(A, C);
  const P = vMid(A, D);

  const edges: Scene3DData['edges'] = [
    { from: 'B', to: 'C', group: 'base' },
    { from: 'C', to: 'D', group: 'base', hidden: true },
    { from: 'D', to: 'B', group: 'base', hidden: true },
    { from: 'A', to: 'B', group: 'base' },
    { from: 'A', to: 'C', group: 'base' },
    { from: 'A', to: 'D', group: 'base', hidden: true },
    { from: 'M', to: 'N', group: 'aux' },
    { from: 'M', to: 'P', group: 'aux', hidden: true },
    { from: 'N', to: 'P', group: 'aux', hidden: true },
  ];
  let faces: Scene3DData['faces'] = [];
  let caption = 'Tứ diện ABCD. M, N, P là trung điểm AB, AC, AD.';
  if (state === 'partA') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'C', group: 'pairA', strokeWidth: 3.2 });
    faces = [{ points: ['B', 'C', 'D'], fill: 'var(--graph)', opacity: 0.11 }];
    caption = 'Ý a: MN là đường trung bình △ABC ⇒ MN ∥ BC, BC ⊂ (BCD), M ∉ (BCD) ⇒ MN ∥ (BCD).';
  } else if (state === 'partB') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'C', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'M', to: 'P', group: 'pairB', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'D', group: 'pairB', strokeWidth: 3.2 });
    faces = [
      { points: ['M', 'N', 'P'], fill: 'var(--accent)', opacity: 0.18 },
      { points: ['B', 'C', 'D'], fill: 'var(--graph)', opacity: 0.11 },
    ];
    caption = 'Ý b: MN ∥ BC và MP ∥ BD cắt nhau tại M ⇒ (MNP) ∥ (BCD).';
  }
  return {
    id: 'tetra_midpoints',
    title: 'Tứ diện · Ba trung điểm M, N, P',
    subtitle: 'M, N, P lần lượt là trung điểm AB, AC, AD',
    points: { A, B, C, D, M, N, P },
    edges,
    faces,
    center: { x: 1.9, y: 1.3, z: 1.4 },
    defaultYaw: 0.4,
    defaultPitch: 0.42,
    scale: 52,
    caption,
  };
}

function buildTetraThales(state: ProofState): Scene3DData {
  const A: Vec3 = { x: 1.6, y: 1.2, z: 4.1 };
  const B: Vec3 = { x: 0, y: 0, z: 0 };
  const C: Vec3 = { x: 4.2, y: 0.4, z: 0 };
  const D: Vec3 = { x: 1.7, y: 3.5, z: 0 };
  const t = 2 / 3;
  const M = vLerp(A, B, t);
  const N = vLerp(A, C, t);
  const P = vLerp(A, D, t);

  const edges: Scene3DData['edges'] = [
    { from: 'B', to: 'C', group: 'base' },
    { from: 'C', to: 'D', group: 'base', hidden: true },
    { from: 'D', to: 'B', group: 'base', hidden: true },
    { from: 'A', to: 'B', group: 'base' },
    { from: 'A', to: 'C', group: 'base' },
    { from: 'A', to: 'D', group: 'base', hidden: true },
    { from: 'M', to: 'N', group: 'aux' },
    { from: 'M', to: 'P', group: 'aux', hidden: true },
    { from: 'N', to: 'P', group: 'aux', hidden: true },
  ];
  let faces: Scene3DData['faces'] = [];
  let caption = 'Tứ diện ABCD. Lấy M, N, P trên AB, AC, AD sao cho AM/AB = AN/AC = AP/AD = 2/3.';
  if (state === 'partA') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'C', group: 'pairA', strokeWidth: 3.2 });
    faces = [{ points: ['B', 'C', 'D'], fill: 'var(--graph)', opacity: 0.11 }];
    caption = 'Ý a: Theo Thales đảo trong △ABC, AM/AB = AN/AC = 2/3 ⇒ MN ∥ BC ⇒ MN ∥ (BCD).';
  } else if (state === 'partB') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'C', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'M', to: 'P', group: 'pairB', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'D', group: 'pairB', strokeWidth: 3.2 });
    faces = [
      { points: ['M', 'N', 'P'], fill: 'var(--accent)', opacity: 0.18 },
      { points: ['B', 'C', 'D'], fill: 'var(--graph)', opacity: 0.11 },
    ];
    caption = 'Ý b: MN ∥ BC và MP ∥ BD cắt nhau tại M ⇒ (MNP) ∥ (BCD).';
  }
  return {
    id: 'tetra_thales',
    title: 'Tứ diện · Tỉ lệ Thales 2/3',
    subtitle: 'AM/AB = AN/AC = AP/AD = 2/3',
    points: { A, B, C, D, M, N, P },
    edges,
    faces,
    center: { x: 1.9, y: 1.3, z: 1.4 },
    defaultYaw: 0.4,
    defaultPitch: 0.42,
    scale: 52,
    caption,
  };
}

function buildPyramidCentroids(state: ProofState): Scene3DData {
  const S: Vec3 = { x: 1.6, y: 1.2, z: 4.1 };
  const A: Vec3 = { x: 0, y: 0, z: 0 };
  const B: Vec3 = { x: 4.2, y: 0.3, z: 0 };
  const C: Vec3 = { x: 1.7, y: 3.4, z: 0 };
  const M = vMid(A, B);
  const N = vMid(B, C);
  const P = vMid(C, A);
  const G1 = vCentroid(S, A, B);
  const G2 = vCentroid(S, B, C);
  const G3 = vCentroid(S, C, A);

  const edges: Scene3DData['edges'] = [
    { from: 'A', to: 'B', group: 'base' },
    { from: 'B', to: 'C', group: 'base' },
    { from: 'C', to: 'A', group: 'base', hidden: true },
    { from: 'S', to: 'A', group: 'base' },
    { from: 'S', to: 'B', group: 'base' },
    { from: 'S', to: 'C', group: 'base' },
    { from: 'S', to: 'M', group: 'diag', hidden: true },
    { from: 'S', to: 'N', group: 'diag', hidden: true },
    { from: 'S', to: 'P', group: 'diag', hidden: true },
    { from: 'G1', to: 'G2', group: 'aux' },
    { from: 'G2', to: 'G3', group: 'aux', hidden: true },
    { from: 'G3', to: 'G1', group: 'aux', hidden: true },
  ];
  let faces: Scene3DData['faces'] = [];
  let caption = 'Tứ diện S.ABC. G1, G2, G3 là trọng tâm các tam giác SAB, SBC, SCA (M, N, P là trung điểm AB, BC, CA).';
  if (state === 'partA') {
    edges.push({ from: 'G1', to: 'G2', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.0, hidden: true });
    faces = [{ points: ['A', 'B', 'C'], fill: 'var(--graph)', opacity: 0.1 }];
    caption = 'Ý a: SG1/SM = SG2/SN = 2/3 ⇒ G1G2 ∥ MN ⊂ (ABC), G1 ∉ (ABC) ⇒ G1G2 ∥ (ABC).';
  } else if (state === 'partB') {
    edges.push({ from: 'G1', to: 'G2', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3.0, hidden: true });
    edges.push({ from: 'G2', to: 'G3', group: 'pairB', strokeWidth: 3.2 });
    edges.push({ from: 'N', to: 'P', group: 'pairB', strokeWidth: 3.0, hidden: true });
    faces = [
      { points: ['G1', 'G2', 'G3'], fill: 'var(--accent)', opacity: 0.18 },
      { points: ['A', 'B', 'C'], fill: 'var(--graph)', opacity: 0.1 },
    ];
    caption = 'Ý b: G1G2 ∥ MN và G2G3 ∥ NP cắt nhau tại G2 ⇒ (G1G2G3) ∥ (ABC).';
  }
  return {
    id: 'pyramid_centroids',
    title: 'Tứ diện · Trọng tâm các mặt bên',
    subtitle: 'G1, G2, G3 là trọng tâm △SAB, △SBC, △SCA',
    points: { S, A, B, C, M, N, P, G1, G2, G3 },
    edges,
    faces,
    center: { x: 1.9, y: 1.3, z: 1.4 },
    defaultYaw: 0.35,
    defaultPitch: 0.44,
    scale: 52,
    caption,
  };
}

function buildTwoParallelograms(state: ProofState): Scene3DData {
  // Two non-coplanar parallelograms ABCD and ABEF sharing side AB, centers O1, O2
  const A: Vec3 = { x: 0, y: 0, z: 0 };
  const B: Vec3 = { x: 4, y: 0, z: 0 };
  const D: Vec3 = { x: 1, y: 3, z: 0 };
  const C: Vec3 = vSub(vAdd(B, D), A);
  const F: Vec3 = { x: 0.8, y: 0.7, z: 3.2 };
  const E: Vec3 = vSub(vAdd(B, F), A);
  const O1 = vMid(A, C);
  const O2 = vMid(A, E);

  const edges: Scene3DData['edges'] = [
    { from: 'A', to: 'B', group: 'base' },
    { from: 'B', to: 'C', group: 'base' },
    { from: 'C', to: 'D', group: 'base', hidden: true },
    { from: 'D', to: 'A', group: 'base', hidden: true },
    { from: 'A', to: 'F', group: 'base' },
    { from: 'F', to: 'E', group: 'base' },
    { from: 'E', to: 'B', group: 'base' },
    { from: 'D', to: 'F', group: 'base', hidden: true },
    { from: 'C', to: 'E', group: 'base' },
    { from: 'B', to: 'D', group: 'diag', hidden: true },
    { from: 'B', to: 'F', group: 'diag', hidden: true },
    { from: 'O1', to: 'O2', group: 'aux' },
  ];
  let faces: Scene3DData['faces'] = [];
  let caption = 'Hai hình bình hành ABCD và ABEF không đồng phẳng có tâm O1, O2.';
  if (state === 'partA') {
    edges.push({ from: 'O1', to: 'O2', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'D', to: 'F', group: 'pairA', strokeWidth: 3.2 });
    faces = [{ points: ['A', 'D', 'F'], fill: 'var(--graph)', opacity: 0.14 }];
    caption = 'Ý a: Trong △BDF, O1O2 là đường trung bình ⇒ O1O2 ∥ DF ⊂ (ADF), O1 ∉ (ADF) ⇒ O1O2 ∥ (ADF).';
  } else if (state === 'partB') {
    edges.push({ from: 'A', to: 'D', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'C', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'A', to: 'F', group: 'pairB', strokeWidth: 3.2 });
    edges.push({ from: 'B', to: 'E', group: 'pairB', strokeWidth: 3.2 });
    faces = [
      { points: ['A', 'D', 'F'], fill: 'var(--accent)', opacity: 0.18 },
      { points: ['B', 'C', 'E'], fill: 'var(--graph)', opacity: 0.14 },
    ];
    caption = 'Ý b: AD ∥ BC và AF ∥ BE cắt nhau tại A ⇒ (ADF) ∥ (BCE).';
  }
  return {
    id: 'two_parallelograms',
    title: 'Hai hình bình hành không đồng phẳng',
    subtitle: 'ABCD và ABEF chung cạnh AB, tâm O1 và O2',
    points: { A, B, C, D, E, F, O1, O2 },
    edges,
    faces,
    center: { x: 2.3, y: 1.3, z: 1.3 },
    defaultYaw: 0.36,
    defaultPitch: 0.4,
    scale: 52,
    caption,
  };
}

function buildPyramidBaseCenter(state: ProofState): Scene3DData {
  // Pyramid S.ABCD parallelogram base center O; I, J midpoints of SB, SC
  const A: Vec3 = { x: 0, y: 0, z: 0 };
  const B: Vec3 = { x: 4, y: 0, z: 0 };
  const D: Vec3 = { x: 1, y: 3, z: 0 };
  const C: Vec3 = vSub(vAdd(B, D), A);
  const S: Vec3 = { x: 1.2, y: 1.0, z: 4 };
  const O = vMid(A, C);
  const I = vMid(S, B);
  const J = vMid(S, C);

  const edges: Scene3DData['edges'] = [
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
    { from: 'I', to: 'J', group: 'aux' },
    { from: 'O', to: 'I', group: 'aux', hidden: true },
    { from: 'O', to: 'J', group: 'aux', hidden: true },
  ];
  let faces: Scene3DData['faces'] = [];
  let caption = 'Hình chóp S.ABCD đáy hình bình hành tâm O. I, J lần lượt là trung điểm SB, SC.';
  if (state === 'partA') {
    edges.push({ from: 'O', to: 'I', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'S', to: 'D', group: 'pairA', strokeWidth: 3.2, hidden: true });
    faces = [{ points: ['S', 'A', 'D'], fill: 'var(--graph)', opacity: 0.13 }];
    caption = 'Ý a: Trong △SBD, OI là đường trung bình ⇒ OI ∥ SD ⊂ (SAD), O ∉ (SAD) ⇒ OI ∥ (SAD).';
  } else if (state === 'partB') {
    edges.push({ from: 'O', to: 'I', group: 'pairA', strokeWidth: 3.2 });
    edges.push({ from: 'S', to: 'D', group: 'pairA', strokeWidth: 3.2, hidden: true });
    edges.push({ from: 'I', to: 'J', group: 'pairB', strokeWidth: 3.2 });
    edges.push({ from: 'A', to: 'D', group: 'pairB', strokeWidth: 3.2, hidden: true });
    faces = [
      { points: ['O', 'I', 'J'], fill: 'var(--accent)', opacity: 0.18 },
      { points: ['S', 'A', 'D'], fill: 'var(--graph)', opacity: 0.13 },
    ];
    caption = 'Ý b: OI ∥ SD và IJ ∥ BC ∥ AD. Hai đường cắt nhau tại I ⇒ (OIJ) ∥ (SAD).';
  }
  return {
    id: 'pyramid_base_center',
    title: 'Hình chóp · Tâm đáy O và I, J trên SB, SC',
    subtitle: 'I, J là trung điểm SB, SC',
    points: { A, B, C, D, S, O, I, J },
    edges,
    faces,
    center: { x: 2.3, y: 1.4, z: 1.4 },
    defaultYaw: 0.42,
    defaultPitch: 0.46,
    scale: 52,
    caption,
  };
}

const midpoint = (a: Vec3, b: Vec3): Vec3 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });

function buildTriangularPrism(state: ProofState): Scene3DData {
  const A = { x: 0, y: 0, z: 0 };
  const B = { x: 4, y: 0, z: 0 };
  const C = { x: 1.4, y: 3, z: 0 };
  const shift = { x: 0.6, y: 0.4, z: 3.2 };
  const Ap = { x: A.x + shift.x, y: A.y + shift.y, z: A.z + shift.z };
  const Bp = { x: B.x + shift.x, y: B.y + shift.y, z: B.z + shift.z };
  const Cp = { x: C.x + shift.x, y: C.y + shift.y, z: C.z + shift.z };
  const M = midpoint(A, B);
  const N = midpoint(A, C);
  const P = midpoint(Ap, Bp);
  const edges: Scene3DData['edges'] = [
    { from: 'A', to: 'B' },
    { from: 'B', to: 'C' },
    { from: 'A', to: 'C', hidden: true },
    { from: 'Ap', to: 'Bp' },
    { from: 'Bp', to: 'Cp' },
    { from: 'Cp', to: 'Ap' },
    { from: 'A', to: 'Ap' },
    { from: 'B', to: 'Bp' },
    { from: 'C', to: 'Cp', hidden: true },
  ];
  const faces: NonNullable<Scene3DData['faces']> = [];
  let caption = 'Hình lăng trụ tam giác ABC.A′B′C′ với M, N, P lần lượt là trung điểm AB, AC, A′B′.';
  if (state === 'partA') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3 });
    edges.push({ from: 'B', to: 'C', group: 'pairA', strokeWidth: 3 });
    faces.push({ points: ['B', 'C', 'Cp', 'Bp'], fill: 'var(--graph)', opacity: 0.14 });
    caption = 'Ý a: MN là đường trung bình ΔABC ⇒ MN ∥ BC ⊂ (BCC′B′), M ∉ (BCC′B′) ⇒ MN ∥ (BCC′B′).';
  } else if (state === 'partB') {
    edges.push({ from: 'M', to: 'N', group: 'pairA', strokeWidth: 3 });
    edges.push({ from: 'B', to: 'C', group: 'pairA', strokeWidth: 3 });
    edges.push({ from: 'M', to: 'P', group: 'pairB', strokeWidth: 3 });
    edges.push({ from: 'B', to: 'Bp', group: 'pairB', strokeWidth: 3 });
    edges.push({ from: 'N', to: 'P', group: 'aux', hidden: true });
    faces.push({ points: ['M', 'N', 'P'], fill: 'var(--accent)', opacity: 0.22 });
    faces.push({ points: ['B', 'C', 'Cp', 'Bp'], fill: 'var(--graph)', opacity: 0.14 });
    caption = 'Ý b: MN ∥ BC và MP ∥ BB′ (do AM = A′P, AM ∥ A′P). Hai đường cắt nhau tại M ⇒ (MNP) ∥ (BCC′B′).';
  }
  return {
    id: 'triangular_prism',
    title: 'Lăng trụ tam giác ABC.A′B′C′',
    subtitle: 'M, N, P là trung điểm AB, AC, A′B′',
    points: { A, B, C, Ap, Bp, Cp, M, N, P },
    edges,
    faces,
    center: { x: 2.0, y: 1.2, z: 1.6 },
    defaultYaw: 0.38,
    defaultPitch: 0.42,
    scale: 52,
    caption,
  };
}

function buildParallelepiped(state: ProofState): Scene3DData {
  const A = { x: 0, y: 0, z: 0 };
  const B = { x: 3.8, y: 0, z: 0 };
  const D = { x: 1.0, y: 2.5, z: 0 };
  const C = { x: B.x + D.x - A.x, y: B.y + D.y - A.y, z: 0 };
  const shift = { x: 0.7, y: 0.5, z: 2.9 };
  const Ap = { x: A.x + shift.x, y: A.y + shift.y, z: A.z + shift.z };
  const Bp = { x: B.x + shift.x, y: B.y + shift.y, z: B.z + shift.z };
  const Cp = { x: C.x + shift.x, y: C.y + shift.y, z: C.z + shift.z };
  const Dp = { x: D.x + shift.x, y: D.y + shift.y, z: D.z + shift.z };
  const M = midpoint(A, Ap);
  const N = midpoint(A, B);
  const P = midpoint(A, D);
  const edges: Scene3DData['edges'] = [
    { from: 'A', to: 'B' },
    { from: 'B', to: 'C' },
    { from: 'C', to: 'D', hidden: true },
    { from: 'D', to: 'A', hidden: true },
    { from: 'Ap', to: 'Bp' },
    { from: 'Bp', to: 'Cp' },
    { from: 'Cp', to: 'Dp' },
    { from: 'Dp', to: 'Ap' },
    { from: 'A', to: 'Ap' },
    { from: 'B', to: 'Bp' },
    { from: 'C', to: 'Cp' },
    { from: 'D', to: 'Dp', hidden: true },
  ];
  const faces: NonNullable<Scene3DData['faces']> = [];
  let caption = 'Hình hộp ABCD.A′B′C′D′ với M, N, P là trung điểm AA′, AB, AD.';
  if (state === 'partA') {
    edges.push({ from: 'N', to: 'P', group: 'pairA', strokeWidth: 3, hidden: true });
    edges.push({ from: 'B', to: 'D', group: 'pairA', strokeWidth: 3, hidden: true });
    faces.push({ points: ['Ap', 'B', 'D'], fill: 'var(--graph)', opacity: 0.14 });
    caption = 'Ý a: NP là đường trung bình ΔABD ⇒ NP ∥ BD ⊂ (A′BD), N ∉ (A′BD) ⇒ NP ∥ (A′BD).';
  } else if (state === 'partB') {
    edges.push({ from: 'N', to: 'P', group: 'pairA', strokeWidth: 3, hidden: true });
    edges.push({ from: 'B', to: 'D', group: 'pairA', strokeWidth: 3, hidden: true });
    edges.push({ from: 'M', to: 'P', group: 'pairB', strokeWidth: 3, hidden: true });
    edges.push({ from: 'Ap', to: 'D', group: 'pairB', strokeWidth: 3, hidden: true });
    edges.push({ from: 'M', to: 'N', group: 'aux' });
    faces.push({ points: ['M', 'N', 'P'], fill: 'var(--accent)', opacity: 0.24 });
    faces.push({ points: ['Ap', 'B', 'D'], fill: 'var(--graph)', opacity: 0.14 });
    caption = 'Ý b: NP ∥ BD và MP ∥ A′D (đường trung bình ΔAA′D). Hai đường cắt nhau tại P ⇒ (MNP) ∥ (A′BD).';
  }
  return {
    id: 'parallelepiped',
    title: 'Hình hộp ABCD.A′B′C′D′',
    subtitle: 'M, N, P là trung điểm AA′, AB, AD',
    points: { A, B, C, D, Ap, Bp, Cp, Dp, M, N, P },
    edges,
    faces,
    center: { x: 2.6, y: 1.5, z: 1.45 },
    defaultYaw: 0.45,
    defaultPitch: 0.42,
    scale: 48,
    caption,
  };
}

export const GEOMETRY_TEMPLATES: GeometryTemplate[] = [
  {
    id: 'pyramid_parallelogram',
    shortTitle: 'Chóp đáy HBH (1.21)',
    prompt:
      'Cho hình chóp $S.ABCD$ có đáy là hình bình hành tâm $O$. Gọi $M, N$ lần lượt là trung điểm $SA, SD$.\n- a. Chứng minh $MN \\parallel (ABCD)$.\n- b. Chứng minh $(OMN) \\parallel (SBC)$.',
    partALabel: 'Ý a · $MN \\parallel (ABCD)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(OMN) \\parallel (SBC)$ (0,5 điểm)',
    partASolution:
      'Trong $\\triangle SAD$, $M$ và $N$ là trung điểm $SA, SD$ nên $MN$ là đường trung bình $\\Rightarrow MN \\parallel AD$. Ta có $AD \\subset (ABCD)$ và $MN \\not\\subset (ABCD)$ vì $M \\notin (ABCD)$. Vậy $MN \\parallel (ABCD)$.',
    partBSolution:
      'Vì $O$ là tâm hình bình hành $ABCD$ nên $O$ là trung điểm $BD$. Trong $\\triangle SBD$, $N$ và $O$ là trung điểm $SD, BD$ nên $ON \\parallel SB$ (1). Theo ý a, $MN \\parallel AD$; lại có $AD \\parallel BC$ nên $MN \\parallel BC$ (2). Từ (1), (2), hai đường $ON, MN$ cắt nhau tại $N$ trong $(OMN)$, lần lượt song song với $SB, BC$ trong $(SBC)$, và hai mặt phẳng phân biệt vì $O \\notin (SBC)$. Suy ra $(OMN) \\parallel (SBC)$.',
    rubricA: ['Chỉ ra $MN$ là đường trung bình $\\triangle SAD \\Rightarrow MN \\parallel AD$', 'Nêu đủ $AD \\subset (ABCD)$ và $MN \\not\\subset (ABCD) \\Rightarrow MN \\parallel (ABCD)$'],
    rubricB: ['Chứng minh $ON \\parallel SB$ (1) và $MN \\parallel BC$ (2)', 'Nêu giao điểm $N$, hai mặt phẳng phân biệt và kết luận $(OMN) \\parallel (SBC)$'],
    buildScene: buildScene121,
    verify: {
      partAParallel: { a1: 'M', a2: 'N', b1: 'A', b2: 'D' },
      partAPlane: ['A', 'B', 'C'],
      partAOutsidePoint: 'M',
      partBPlane1: ['O', 'M', 'N'],
      partBPlane2: ['S', 'B', 'C'],
      partBPairs: [
        { a1: 'M', a2: 'N', b1: 'B', b2: 'C' },
        { a1: 'O', a2: 'N', b1: 'S', b2: 'B' },
      ],
    },
  },
  {
    id: 'pyramid_rectangle',
    shortTitle: 'Chóp đáy HCN (Đề A)',
    prompt:
      'Cho hình chóp $S.ABCD$ có đáy là hình chữ nhật tâm $O$. Gọi $M, N$ lần lượt là trung điểm $SC, SD$.\n- a. Chứng minh $OM \\parallel (SAD)$.\n- b. Chứng minh $(OMN) \\parallel (SAB)$.',
    partALabel: 'Ý a · $OM \\parallel (SAD)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(OMN) \\parallel (SAB)$ (0,5 điểm)',
    partASolution:
      '$O$ là trung điểm $AC$. Trong $\\triangle SCA$, $O$ và $M$ là trung điểm $CA, CS$ nên $OM \\parallel SA$. Vì $SA \\subset (SAD)$ và $OM \\not\\subset (SAD)$ (vì $O$ nằm trong đáy nhưng $O \\notin AD$), suy ra $OM \\parallel (SAD)$.',
    partBSolution:
      'Trong $\\triangle SCD$, $MN$ là đường trung bình nên $MN \\parallel CD$; lại có $CD \\parallel AB$ nên $MN \\parallel AB$ (1). Theo ý a, $OM \\parallel SA$ (2). Từ (1), (2), hai đường $OM, MN$ cắt nhau tại $M$ trong $(OMN)$, lần lượt song song với $SA, AB$ trong $(SAB)$, hai mặt phẳng phân biệt vì $O \\notin (SAB)$. Suy ra $(OMN) \\parallel (SAB)$.',
    rubricA: ['Chỉ ra $OM \\parallel SA$ trong $\\triangle SCA$', 'Nêu đủ $SA \\subset (SAD)$ và $OM \\not\\subset (SAD) \\Rightarrow OM \\parallel (SAD)$'],
    rubricB: ['Chứng minh $MN \\parallel AB$ (1) và $OM \\parallel SA$ (2)', 'Nêu giao điểm $M$, hai mặt phẳng phân biệt và kết luận $(OMN) \\parallel (SAB)$'],
    buildScene: buildSceneExamA21,
    verify: {
      partAParallel: { a1: 'O', a2: 'M', b1: 'S', b2: 'A' },
      partAPlane: ['S', 'A', 'D'],
      partAOutsidePoint: 'O',
      partBPlane1: ['O', 'M', 'N'],
      partBPlane2: ['S', 'A', 'B'],
      partBPairs: [
        { a1: 'M', a2: 'N', b1: 'A', b2: 'B' },
        { a1: 'O', a2: 'M', b1: 'S', b2: 'A' },
      ],
    },
  },
  {
    id: 'pyramid_trapezoid',
    shortTitle: 'Chóp đáy hình thang',
    prompt:
      'Cho hình chóp $S.ABCD$ có đáy là hình thang ($AB \\parallel CD$, $AB = 2CD$). Gọi $M, P$ lần lượt là trung điểm $SA, AB$.\n- a. Chứng minh $MP \\parallel (SBC)$.\n- b. Chứng minh $(MPD) \\parallel (SBC)$.',
    partALabel: 'Ý a · $MP \\parallel (SBC)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(MPD) \\parallel (SBC)$ (0,5 điểm)',
    partASolution:
      'Trong $\\triangle SAB$, $M$ và $P$ là trung điểm $SA, AB$ nên $MP$ là đường trung bình $\\Rightarrow MP \\parallel SB$. Ta có $SB \\subset (SBC)$ và $MP \\not\\subset (SBC)$ vì $M \\notin (SBC)$. Vậy $MP \\parallel (SBC)$.',
    partBSolution:
      'Vì $P$ là trung điểm $AB$ và $AB = 2CD$ nên $PB = CD$; lại có $PB \\parallel CD$, suy ra tứ giác $PBCD$ là hình bình hành $\\Rightarrow PD \\parallel BC$ (1). Theo ý a, $MP \\parallel SB$ (2). Từ (1), (2), hai đường $PD, MP$ cắt nhau tại $P$ trong $(MPD)$, lần lượt song song với $BC, SB$ trong $(SBC)$, hai mặt phẳng phân biệt vì $D \\notin (SBC)$. Suy ra $(MPD) \\parallel (SBC)$.',
    rubricA: ['Chỉ ra $MP \\parallel SB$ trong $\\triangle SAB$', 'Nêu đủ $SB \\subset (SBC)$ và $MP \\not\\subset (SBC) \\Rightarrow MP \\parallel (SBC)$'],
    rubricB: ['Chứng minh $PBCD$ là hình bình hành $\\Rightarrow PD \\parallel BC$ (1)', 'Kết hợp $MP \\parallel SB$ (2), giao điểm $P$ và hai mặt phẳng phân biệt'],
    buildScene: buildPyramidTrapezoid,
    verify: {
      partAParallel: { a1: 'M', a2: 'P', b1: 'S', b2: 'B' },
      partAPlane: ['S', 'B', 'C'],
      partAOutsidePoint: 'M',
      partBPlane1: ['M', 'P', 'D'],
      partBPlane2: ['S', 'B', 'C'],
      partBPairs: [
        { a1: 'M', a2: 'P', b1: 'S', b2: 'B' },
        { a1: 'P', a2: 'D', b1: 'B', b2: 'C' },
      ],
    },
  },
  {
    id: 'tetra_midpoints',
    shortTitle: 'Tứ diện 3 trung điểm',
    prompt:
      'Cho tứ diện $ABCD$. Gọi $M, N, P$ lần lượt là trung điểm các cạnh $AB, AC, AD$.\n- a. Chứng minh $MN \\parallel (BCD)$.\n- b. Chứng minh $(MNP) \\parallel (BCD)$.',
    partALabel: 'Ý a · $MN \\parallel (BCD)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(MNP) \\parallel (BCD)$ (0,5 điểm)',
    partASolution:
      'Trong $\\triangle ABC$, $M$ và $N$ là trung điểm $AB, AC$ nên $MN$ là đường trung bình $\\Rightarrow MN \\parallel BC$. Ta có $BC \\subset (BCD)$ và $MN \\not\\subset (BCD)$ vì $M \\notin (BCD)$. Vậy $MN \\parallel (BCD)$.',
    partBSolution:
      'Theo ý a, $MN \\parallel BC$ (1). Trong $\\triangle ABD$, $M$ và $P$ là trung điểm $AB, AD$ nên $MP \\parallel BD$ (2). Từ (1), (2), hai đường $MN, MP$ cắt nhau tại $M$ trong $(MNP)$, lần lượt song song với $BC, BD$ trong $(BCD)$, hai mặt phẳng phân biệt vì $M \\notin (BCD)$. Suy ra $(MNP) \\parallel (BCD)$.',
    rubricA: ['Chỉ ra $MN \\parallel BC$ trong $\\triangle ABC$', 'Nêu đủ $BC \\subset (BCD)$ và $MN \\not\\subset (BCD)$'],
    rubricB: ['Chứng minh $MP \\parallel BD$ (2) và dùng lại $MN \\parallel BC$ (1)', 'Nêu giao điểm $M$, phân biệt hai mặt phẳng và kết luận'],
    buildScene: buildTetraMidpoints,
    verify: {
      partAParallel: { a1: 'M', a2: 'N', b1: 'B', b2: 'C' },
      partAPlane: ['B', 'C', 'D'],
      partAOutsidePoint: 'M',
      partBPlane1: ['M', 'N', 'P'],
      partBPlane2: ['B', 'C', 'D'],
      partBPairs: [
        { a1: 'M', a2: 'N', b1: 'B', b2: 'C' },
        { a1: 'M', a2: 'P', b1: 'B', b2: 'D' },
      ],
    },
  },
  {
    id: 'tetra_thales',
    shortTitle: 'Tứ diện tỉ lệ 2/3',
    prompt:
      'Cho tứ diện $ABCD$. Lấy $M, N, P$ lần lượt trên các cạnh $AB, AC, AD$ sao cho $\\dfrac{AM}{AB} = \\dfrac{AN}{AC} = \\dfrac{AP}{AD} = \\dfrac{2}{3}$.\n- a. Chứng minh $MN \\parallel (BCD)$.\n- b. Chứng minh $(MNP) \\parallel (BCD)$.',
    partALabel: 'Ý a · $MN \\parallel (BCD)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(MNP) \\parallel (BCD)$ (0,5 điểm)',
    partASolution:
      'Trong $\\triangle ABC$, vì $\\dfrac{AM}{AB} = \\dfrac{AN}{AC} = \\dfrac{2}{3}$ (cùng đo từ đỉnh $A$), theo định lý Thales đảo suy ra $MN \\parallel BC$. Ta có $BC \\subset (BCD)$ và $MN \\not\\subset (BCD)$ vì $M \\notin (BCD)$. Vậy $MN \\parallel (BCD)$.',
    partBSolution:
      'Theo ý a, $MN \\parallel BC$ (1). Trong $\\triangle ABD$, vì $\\dfrac{AM}{AB} = \\dfrac{AP}{AD} = \\dfrac{2}{3}$ nên theo Thales đảo suy ra $MP \\parallel BD$ (2). Từ (1), (2), $MN$ và $MP$ cắt nhau tại $M$ trong $(MNP)$, lần lượt song song với $BC, BD$ trong $(BCD)$, hai mặt phẳng phân biệt vì $M \\notin (BCD)$. Suy ra $(MNP) \\parallel (BCD)$.',
    rubricA: ['Dùng Thales đảo đúng tỉ số từ đỉnh $A$: $MN \\parallel BC$', 'Nêu $BC \\subset (BCD)$ và $MN \\not\\subset (BCD)$'],
    rubricB: ['Dùng Thales đảo trong $\\triangle ABD$: $MP \\parallel BD$ (2)', 'Nêu giao điểm $M$, phân biệt hai mặt phẳng và kết luận'],
    buildScene: buildTetraThales,
    verify: {
      partAParallel: { a1: 'M', a2: 'N', b1: 'B', b2: 'C' },
      partAPlane: ['B', 'C', 'D'],
      partAOutsidePoint: 'M',
      partBPlane1: ['M', 'N', 'P'],
      partBPlane2: ['B', 'C', 'D'],
      partBPairs: [
        { a1: 'M', a2: 'N', b1: 'B', b2: 'C' },
        { a1: 'M', a2: 'P', b1: 'B', b2: 'D' },
      ],
    },
  },
  {
    id: 'pyramid_centroids',
    shortTitle: 'Tứ diện trọng tâm mặt bên',
    prompt:
      'Cho tứ diện $S.ABC$. Gọi $G_1, G_2, G_3$ lần lượt là trọng tâm các tam giác $SAB, SBC, SCA$.\n- a. Chứng minh $G_1G_2 \\parallel (ABC)$.\n- b. Chứng minh $(G_1G_2G_3) \\parallel (ABC)$.',
    partALabel: 'Ý a · $G_1G_2 \\parallel (ABC)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(G_1G_2G_3) \\parallel (ABC)$ (0,5 điểm)',
    partASolution:
      'Gọi $M, N, P$ lần lượt là trung điểm $AB, BC, CA$. Vì $G_1, G_2$ là trọng tâm $\\triangle SAB, \\triangle SBC$ nên $\\dfrac{SG_1}{SM} = \\dfrac{SG_2}{SN} = \\dfrac{2}{3}$. Theo Thales đảo trong $\\triangle SMN$, suy ra $G_1G_2 \\parallel MN$. Lại có $MN \\subset (ABC)$ và $G_1G_2 \\not\\subset (ABC)$ ($G_1 \\notin (ABC)$), nên $G_1G_2 \\parallel (ABC)$.',
    partBSolution:
      'Theo ý a, $G_1G_2 \\parallel MN$ (1). Tương tự, trong $\\triangle SNP$, $\\dfrac{SG_2}{SN} = \\dfrac{SG_3}{SP} = \\dfrac{2}{3} \\Rightarrow G_2G_3 \\parallel NP$ (2). Từ (1), (2), $G_1G_2$ và $G_2G_3$ cắt nhau tại $G_2$ trong $(G_1G_2G_3)$, lần lượt song song với $MN, NP$ trong $(ABC)$, và hai mặt phẳng phân biệt vì $G_2 \\notin (ABC)$. Suy ra $(G_1G_2G_3) \\parallel (ABC)$.',
    rubricA: ['Dùng tỉ số trọng tâm $\\dfrac{SG_1}{SM}=\\dfrac{SG_2}{SN}=\\dfrac{2}{3}$ và Thales đảo suy ra $G_1G_2 \\parallel MN$', 'Nêu $MN \\subset (ABC)$ và $G_1G_2 \\not\\subset (ABC)$'],
    rubricB: ['Tương tự chứng minh $G_2G_3 \\parallel NP$ (2)', 'Nêu giao điểm $G_2$, phân biệt hai mặt phẳng và kết luận'],
    buildScene: buildPyramidCentroids,
    verify: {
      partAParallel: { a1: 'G1', a2: 'G2', b1: 'M', b2: 'N' },
      partAPlane: ['A', 'B', 'C'],
      partAOutsidePoint: 'G1',
      partBPlane1: ['G1', 'G2', 'G3'],
      partBPlane2: ['A', 'B', 'C'],
      partBPairs: [
        { a1: 'G1', a2: 'G2', b1: 'M', b2: 'N' },
        { a1: 'G2', a2: 'G3', b1: 'N', b2: 'P' },
      ],
    },
  },
  {
    id: 'two_parallelograms',
    shortTitle: 'Hai hình bình hành',
    prompt:
      'Cho hai hình bình hành $ABCD$ và $ABEF$ không đồng phẳng có tâm lần lượt là $O_1, O_2$.\n- a. Chứng minh $O_1O_2 \\parallel (ADF)$.\n- b. Chứng minh $(ADF) \\parallel (BCE)$.',
    partALabel: 'Ý a · $O_1O_2 \\parallel (ADF)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(ADF) \\parallel (BCE)$ (0,5 điểm)',
    partASolution:
      'Vì $O_1, O_2$ là tâm hai hình bình hành nên lần lượt là trung điểm $BD$ và $BF$. Trong $\\triangle BDF$, $O_1O_2$ là đường trung bình $\\Rightarrow O_1O_2 \\parallel DF$. Ta có $DF \\subset (ADF)$ và $O_1O_2 \\not\\subset (ADF)$ vì $O_1 \\notin (ADF)$. Vậy $O_1O_2 \\parallel (ADF)$.',
    partBSolution:
      'Vì $ABCD$ là hình bình hành nên $AD \\parallel BC$ (1). Vì $ABEF$ là hình bình hành nên $AF \\parallel BE$ (2). Từ (1), (2), hai đường $AD, AF$ cắt nhau tại $A$ trong $(ADF)$, lần lượt song song với $BC, BE$ trong $(BCE)$, và hai mặt phẳng phân biệt vì $A \\notin (BCE)$. Suy ra $(ADF) \\parallel (BCE)$.',
    rubricA: ['Chỉ ra $O_1, O_2$ là trung điểm $BD, BF \\Rightarrow O_1O_2 \\parallel DF$', 'Nêu $DF \\subset (ADF)$ và $O_1O_2 \\not\\subset (ADF)$'],
    rubricB: ['Chứng minh $AD \\parallel BC$ (1) và $AF \\parallel BE$ (2)', 'Nêu giao điểm $A$, phân biệt hai mặt phẳng và kết luận'],
    buildScene: buildTwoParallelograms,
    verify: {
      partAParallel: { a1: 'O1', a2: 'O2', b1: 'D', b2: 'F' },
      partAPlane: ['A', 'D', 'F'],
      partAOutsidePoint: 'O1',
      partBPlane1: ['A', 'D', 'F'],
      partBPlane2: ['B', 'C', 'E'],
      partBPairs: [
        { a1: 'A', a2: 'D', b1: 'B', b2: 'C' },
        { a1: 'A', a2: 'F', b1: 'B', b2: 'E' },
      ],
    },
  },
  {
    id: 'pyramid_base_center',
    shortTitle: 'Chóp tâm đáy & SB, SC',
    prompt:
      'Cho hình chóp $S.ABCD$ có đáy là hình bình hành tâm $O$. Gọi $I, J$ lần lượt là trung điểm $SB, SC$.\n- a. Chứng minh $OI \\parallel (SAD)$.\n- b. Chứng minh $(OIJ) \\parallel (SAD)$.',
    partALabel: 'Ý a · $OI \\parallel (SAD)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(OIJ) \\parallel (SAD)$ (0,5 điểm)',
    partASolution:
      '$O$ là tâm hình bình hành $ABCD$ nên $O$ là trung điểm $BD$. Trong $\\triangle SBD$, $O$ và $I$ là trung điểm $BD, SB$ nên $OI \\parallel SD$. Ta có $SD \\subset (SAD)$ và $OI \\not\\subset (SAD)$ vì $O \\notin (SAD)$. Vậy $OI \\parallel (SAD)$.',
    partBSolution:
      'Theo ý a, $OI \\parallel SD$ (1). Trong $\\triangle SBC$, $IJ$ là đường trung bình nên $IJ \\parallel BC$; lại có $BC \\parallel AD$ nên $IJ \\parallel AD$ (2). Từ (1), (2), hai đường $OI, IJ$ cắt nhau tại $I$ trong $(OIJ)$, lần lượt song song với $SD, AD$ trong $(SAD)$, hai mặt phẳng phân biệt vì $O \\notin (SAD)$. Suy ra $(OIJ) \\parallel (SAD)$.',
    rubricA: ['Chỉ ra $OI$ là đường trung bình $\\triangle SBD \\Rightarrow OI \\parallel SD$', 'Nêu $SD \\subset (SAD)$ và $OI \\not\\subset (SAD)$'],
    rubricB: ['Chứng minh $IJ \\parallel BC \\parallel AD$ (2) và dùng lại $OI \\parallel SD$ (1)', 'Nêu giao điểm $I$, phân biệt hai mặt phẳng và kết luận'],
    buildScene: buildPyramidBaseCenter,
    verify: {
      partAParallel: { a1: 'O', a2: 'I', b1: 'S', b2: 'D' },
      partAPlane: ['S', 'A', 'D'],
      partAOutsidePoint: 'O',
      partBPlane1: ['O', 'I', 'J'],
      partBPlane2: ['S', 'A', 'D'],
      partBPairs: [
        { a1: 'O', a2: 'I', b1: 'S', b2: 'D' },
        { a1: 'I', a2: 'J', b1: 'A', b2: 'D' },
      ],
    },
  },
  {
    id: 'triangular_prism',
    shortTitle: 'Lăng trụ tam giác',
    prompt:
      'Cho hình lăng trụ tam giác $ABC.A\'B\'C\'$. Gọi $M, N, P$ lần lượt là trung điểm các cạnh $AB, AC, A\'B\'$.\n- a. Chứng minh $MN \\parallel (BCC\'B\')$.\n- b. Chứng minh $(MNP) \\parallel (BCC\'B\')$.',
    partALabel: 'Ý a · $MN \\parallel (BCC\'B\')$ (0,5 điểm)',
    partBLabel: 'Ý b · $(MNP) \\parallel (BCC\'B\')$ (0,5 điểm)',
    partASolution:
      'Trong $\\triangle ABC$, $M$ và $N$ là trung điểm $AB, AC$ nên $MN$ là đường trung bình $\\Rightarrow MN \\parallel BC$. Ta có $BC \\subset (BCC\'B\')$ và $MN \\not\\subset (BCC\'B\')$ vì $M \\notin (BCC\'B\')$. Vậy $MN \\parallel (BCC\'B\')$.',
    partBSolution:
      'Theo ý a, $MN \\parallel BC$ (1). Vì $ABB\'A\'$ là hình bình hành và $M, P$ là trung điểm $AB, A\'B\'$ nên $AM = A\'P$ và $AM \\parallel A\'P$, suy ra $AMP A\'$ là hình bình hành $\\Rightarrow MP \\parallel AA\' \\parallel BB\'$ (2). Từ (1), (2), hai đường $MN, MP$ cắt nhau tại $M$ trong $(MNP)$, lần lượt song song với $BC, BB\'$ trong $(BCC\'B\')$, và hai mặt phẳng phân biệt vì $M \\notin (BCC\'B\')$. Suy ra $(MNP) \\parallel (BCC\'B\')$.',
    rubricA: ['Chỉ ra $MN \\parallel BC$ (đường trung bình $\\triangle ABC$)', 'Nêu $BC \\subset (BCC\'B\')$ và $MN \\not\\subset (BCC\'B\')$'],
    rubricB: ['Chứng minh $MP \\parallel BB\'$ (2) và dùng lại $MN \\parallel BC$ (1)', 'Nêu giao điểm $M$, hai mặt phẳng phân biệt và kết luận'],
    buildScene: buildTriangularPrism,
    verify: {
      partAParallel: { a1: 'M', a2: 'N', b1: 'B', b2: 'C' },
      partAPlane: ['B', 'C', 'Cp'],
      partAOutsidePoint: 'M',
      partBPlane1: ['M', 'N', 'P'],
      partBPlane2: ['B', 'C', 'Cp'],
      partBPairs: [
        { a1: 'M', a2: 'N', b1: 'B', b2: 'C' },
        { a1: 'M', a2: 'P', b1: 'B', b2: 'Bp' },
      ],
    },
  },
  {
    id: 'parallelepiped',
    shortTitle: 'Hình hộp',
    prompt:
      'Cho hình hộp $ABCD.A\'B\'C\'D\'$. Gọi $M, N, P$ lần lượt là trung điểm các cạnh $AA\', AB, AD$.\n- a. Chứng minh $NP \\parallel (A\'BD)$.\n- b. Chứng minh $(MNP) \\parallel (A\'BD)$.',
    partALabel: 'Ý a · $NP \\parallel (A\'BD)$ (0,5 điểm)',
    partBLabel: 'Ý b · $(MNP) \\parallel (A\'BD)$ (0,5 điểm)',
    partASolution:
      'Trong $\\triangle ABD$, $N$ và $P$ là trung điểm $AB, AD$ nên $NP$ là đường trung bình $\\Rightarrow NP \\parallel BD$. Ta có $BD \\subset (A\'BD)$ và $NP \\not\\subset (A\'BD)$ vì $N \\notin (A\'BD)$. Vậy $NP \\parallel (A\'BD)$.',
    partBSolution:
      'Theo ý a, $NP \\parallel BD$ (1). Trong $\\triangle AA\'D$, $M$ và $P$ là trung điểm $AA\', AD$ nên $MP$ là đường trung bình $\\Rightarrow MP \\parallel A\'D$ (2). Từ (1), (2), hai đường $NP, MP$ cắt nhau tại $P$ trong $(MNP)$, lần lượt song song với $BD, A\'D$ trong $(A\'BD)$, và hai mặt phẳng phân biệt vì $P \\notin (A\'BD)$. Suy ra $(MNP) \\parallel (A\'BD)$.',
    rubricA: ['Chỉ ra $NP \\parallel BD$ (đường trung bình $\\triangle ABD$)', 'Nêu $BD \\subset (A\'BD)$ và $NP \\not\\subset (A\'BD)$'],
    rubricB: ['Chứng minh $MP \\parallel A\'D$ (2) và dùng lại $NP \\parallel BD$ (1)', 'Nêu giao điểm $P$, hai mặt phẳng phân biệt và kết luận'],
    buildScene: buildParallelepiped,
    verify: {
      partAParallel: { a1: 'N', a2: 'P', b1: 'B', b2: 'D' },
      partAPlane: ['Ap', 'B', 'D'],
      partAOutsidePoint: 'N',
      partBPlane1: ['M', 'N', 'P'],
      partBPlane2: ['Ap', 'B', 'D'],
      partBPairs: [
        { a1: 'N', a2: 'P', b1: 'B', b2: 'D' },
        { a1: 'M', a2: 'P', b1: 'Ap', b2: 'D' },
      ],
    },
  },
];

export const GEOMETRY_TEMPLATE_MAP: Record<GeometryTemplateId, GeometryTemplate> = Object.fromEntries(
  GEOMETRY_TEMPLATES.map((t) => [t.id, t])
) as Record<GeometryTemplateId, GeometryTemplate>;
