/**
 * The Fluffies silhouette as a signed distance field — pure math (no `three`),
 * so the same field polygonises the body, seats the eyes and mouth, and can be
 * sampled by tests.
 *
 * One continuous skin: the oversized head flows into the "Chubby Egg" torso
 * with no neck, the belly swells low, and two short leg stubs leave the bottom.
 * Species proportions and the muzzle / cheek bulges are parameters, so a new
 * species is a set of numbers.
 *
 * Field space: feet at y = -1, top of the head around y = 1.95, centred on x = 0.
 * The rig lifts it by the family's `bodyCenterY`.
 */
import type { FluffiesBodyParams, FluffiesMarking } from './fluffies.parts.ts';

export interface FluffiesFieldInput extends FluffiesBodyParams {
  markings?: FluffiesMarking[];
  /** Flatten the feet at this height (default -1). */
  floor?: number;
  /** Marching-cubes cells per axis (default 84; lower is cheaper, higher is smoother). */
  resolution?: number;
}

export interface FluffiesField {
  sdf(x: number, y: number, z: number): number;
  bounds: { min: [number, number, number]; max: [number, number, number] };
  key: string;
  resolution: number;
  attributes?: Record<string, (p: [number, number, number], n: [number, number, number]) => number>;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Polynomial smooth minimum (quadratic, exact below -k and above k). */
function smin(a: number, b: number, k: number): number {
  if (k <= 0) return Math.min(a, b);
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b * (1 - h) + a * h - k * h * (1 - h);
}

/** Polynomial smooth maximum (for the flat sole). */
function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

/** Approximate distance to an axis-aligned ellipsoid (good enough for marching cubes + sphere tracing). */
function ellipsoid(x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): number {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  const dz = (z - cz) / rz;
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const smallest = Math.min(rx, Math.min(ry, rz));
  return (len - 1) * smallest;
}

/** Distance to a vertical capsule between (x0, y0) and (x0, y1) at radius r. */
function capsuleY(x: number, y: number, z: number, cx: number, y0: number, y1: number, r: number): number {
  const ty = clamp(y, y0, y1);
  const dx = x - cx;
  const dy = y - ty;
  const dz = z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}

/** The full body field: head + torso + leg stubs + muzzle + cheeks, one smooth skin. */
export function createFluffiesField(input: FluffiesFieldInput): FluffiesField {
  const p = input;
  const floor = p.floor ?? -1;
  const markings = p.markings ?? [];
  const kBody = Math.max(0.02, p.blend);
  const kStub = Math.max(0.02, p.blend * 0.55);
  // surface depth (z) of the head at a point on the face, so a bulge can be seated on it
  const faceZAt = (yy: number, xx: number): number => {
    const dy = (yy - p.headY) / hry;
    const dx = xx / hrx;
    return hrz * Math.sqrt(Math.max(0, 1 - dy * dy - dx * dx));
  };

  // head: ellipsoid, with the crown softened toward a flat-ish top when `crown` > 0
  const hrx = p.headR * p.headW;
  const hry = p.headR * p.headH;
  const hrz = p.headR * p.headD;
  const crownY = p.headY + hry * (1 - 0.45 * clamp(p.crown, 0, 1));

  const torsoY0 = p.bottomY;

  const sdf = (x: number, y: number, z: number): number => {
    // ---- head
    let d = ellipsoid(x, y, z, 0, p.headY, 0, hrx, hry, hrz);
    if (p.crown > 0) d = smax(d, y - crownY, 0.12);

    // ---- torso: chest, belly and bottom as one soft pear
    let torso = ellipsoid(x, y, z, 0, p.chestY, 0, p.chestR, Math.max(0.18, (p.chestY - torsoY0) * 0.62), p.chestR * p.torsoD);
    torso = smin(torso, ellipsoid(x, y, z, 0, p.bellyY, 0, p.bellyR, Math.max(0.2, (p.bellyY - torsoY0) * 0.92), p.bellyR * p.torsoD), kBody * 1.2);
    torso = smin(torso, ellipsoid(x, y, z, 0, p.bottomY, 0, p.bottomR, Math.max(0.12, (p.bottomY - floor) * 0.6), p.bottomR * p.torsoD), kBody);

    // ---- leg stubs
    for (const side of [-1, 1]) {
      const leg = capsuleY(x, y, z, side * p.legX, p.legBottom, p.legTop, p.legR);
      torso = smin(torso, leg, kStub);
    }

    // ---- muzzle bulge, standing out of the front of the face
    if (p.muzzleR > 0) {
      const face = Math.sqrt(Math.max(0, 1 - Math.pow((p.muzzleY - p.headY) / hry, 2)));
      const fz = hrz * face;
      const m = ellipsoid(x, y, z, 0, p.muzzleY, fz + p.muzzleR * 0.35 + p.muzzleOut, p.muzzleR * p.muzzleW, p.muzzleR * 0.82, p.muzzleR * 0.72);
      d = smin(d, m, kBody * 0.8);
    }

    // ---- brow ridges, chin and eye sockets: the face is shaped, not painted
    const faceR = Math.sqrt(Math.max(0, 1 - Math.pow((p.muzzleY - p.headY) / hry, 2)));
    const faceZ = hrz * faceR;
    if (p.browR > 0) {
      for (const side of [-1, 1]) {
        const brow = ellipsoid(x, y, z, side * p.browX, p.browY, faceZ * 0.84, p.browR, p.browR * 0.52, p.browR * 0.6);
        d = smin(d, brow, kBody * 0.55);
      }
    }
    // ---- the brow shelf: fur overhanging the top of the eye, so the bead sits in the face
    if (p.browShelfR > 0) {
      const rz = p.browShelfR * 0.72;
      for (const side of [-1, 1]) {
        const cz = faceZAt(p.browY, p.browX) + p.browFront - rz;
        let shelf = ellipsoid(x, y, z, side * p.browX, p.browY, cz, p.browShelfR * 0.95, p.browShelfR * 0.75, rz);
        // a flat underside: the shelf ends in a lip instead of melting back into the forehead
        shelf = smax(shelf, p.browLip - y, 0.025);
        d = smin(d, shelf, kBody * 0.3);
      }
    }
    // ---- the bridge of the snout: a ridge from between the eyes down to the nose
    if (p.bridgeR > 0) {
      const y0 = p.muzzleY + p.bridgeR * 1.4;
      const y1 = p.browY - p.browShelfR * 0.5;
      for (let i = 0; i <= 6; i++) {
        const yy = y0 + ((y1 - y0) * i) / 6;
        const r = p.bridgeR * (1 - 0.4 * (i / 6));
        d = smin(d, ellipsoid(x, y, z, 0, yy, faceZAt(yy, 0) + r * 0.15, r, r * 1.15, r * 0.85), kBody * 0.45);
      }
    }
    if (p.chinR > 0) {
      const chin = ellipsoid(x, y, z, 0, p.muzzleY - 0.17, faceZ * 0.92, p.chinR, p.chinR * 0.72, p.chinR * 0.7);
      d = smin(d, chin, kBody * 0.6);
    }
    if (p.socketR > 0) {
      for (const side of [-1, 1]) {
        // a shallow dish: the sphere sits just outside the skin so only a cap is removed
        const sock = ellipsoid(x, y, z, side * p.browX, p.browY - p.socketR * 0.85, faceZ * 0.98 + p.socketR * 0.42, p.socketR, p.socketR, p.socketR);
        d = smax(d, -sock, 0.03);
      }
    }

    // ---- chubby cheeks
    if (p.cheekR > 0) {
      for (const side of [-1, 1]) {
        const cheek = ellipsoid(x, y, z, side * p.cheekX, p.cheekY, hrz * 0.42, p.cheekR, p.cheekR * 0.86, p.cheekR * 0.9);
        d = smin(d, cheek, kBody * 0.9);
      }
    }

    // ---- one skin
    d = smin(d, torso, kBody);

    // ---- the head sits ON the shoulders: a soft crease round the neck
    const neckY = p.headY - hry * 0.82;
    const ring = Math.hypot(Math.hypot(x, y - neckY) - p.chestR * 0.78, z) - 0.032;
    d = smax(d, -ring, 0.06);

    // ---- flat sole
    d = smax(d, floor - y, 0.04);
    return d;
  };

  // ---- lighter markings (belly patch, face panel, blaze, muzzle) into the fur's secondary colour
  const tint = (x: number, y: number, z: number, nz: number): number => {
    let m = 0;
    for (const mark of markings) {
      const soft = mark.soft ?? 0.25;
      const dx = (x - mark.at[0]) / mark.radii[0];
      const dy = (y - mark.at[1]) / mark.radii[1];
      const r = Math.sqrt(dx * dx + dy * dy);
      let v = smoothstep(1, 1 - soft, r);
      if (mark.front) v *= smoothstep(mark.front - 0.08, mark.front + 0.16, nz);
      if (v > m) m = v;
    }
    return m;
  };

  const bounds = {
    min: [-(p.bellyR + 0.3), floor - 0.04, -(p.bellyR + 0.3)] as [number, number, number],
    max: [p.bellyR + 0.3, Math.max(p.headY + hry, p.chestY + p.chestR) + 0.08, p.bellyR + 0.34] as [number, number, number],
  };
  // the head is wider than the belly on every species
  bounds.min[0] = Math.min(bounds.min[0], -(hrx + 0.06));
  bounds.max[0] = Math.max(bounds.max[0], hrx + 0.06);
  bounds.min[2] = Math.min(bounds.min[2], -(hrz + 0.06));
  bounds.max[2] = Math.max(bounds.max[2], hrz + 0.06);

  return {
    sdf,
    bounds,
    key: `fluffies:${JSON.stringify(p)}`,
    resolution: Math.round(input.resolution ?? 84),
    attributes: {
      furTint: (pos, n) => tint(pos[0], pos[1], pos[2], n[2]),
      // the head rests on the shoulders: darken the fur in the crease where they meet
      furAO: (pos) => {
        const creaseY = p.headY - hry * 0.78;
        const d = (pos[1] - creaseY) / 0.1;
        const band = Math.exp(-d * d);
        const side = 1 - Math.min(1, Math.abs(pos[0]) / 0.6);
        return 1 - 0.38 * band * (0.3 + 0.7 * side);
      },
    },
  };
}

/** Front surface point of the field at (x, y), marching from outside the bounds (field space). */
export function fieldSurfaceAt(field: FluffiesField, x: number, y: number): { z: number; normal: [number, number, number] } | null {
  const z0 = field.bounds.max[2] + 0.4;
  let t = 0;
  for (let i = 0; i < 200 && t < 4; i++) {
    const d = field.sdf(x, y, z0 - t);
    if (d < 1e-4) {
      const z = z0 - t;
      const e = 0.006;
      const nx = field.sdf(x + e, y, z) - field.sdf(x - e, y, z);
      const ny = field.sdf(x, y + e, z) - field.sdf(x, y - e, z);
      const nz = field.sdf(x, y, z + e) - field.sdf(x, y, z - e);
      const len = Math.hypot(nx, ny, nz) || 1;
      return { z, normal: [nx / len, ny / len, nz / len] };
    }
    t += Math.max(d * 0.9, 1e-4);
  }
  return null;
}

/** The muzzle front (z of the body surface at the mouth line) — where the mouth and nose seat. */
export function muzzleFront(field: FluffiesField, y: number): number {
  const hit = fieldSurfaceAt(field, 0, y);
  return hit ? hit.z : 0;
}
