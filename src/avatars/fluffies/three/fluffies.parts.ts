/**
 * The Fluffies part drawer — every species part that is not the body itself:
 * ears, horns, crest, muzzle / beak (+ jaw), feet and tail, plus the driver
 * that turns the `speech` channel into mouth openness and the `ears` / `tail`
 * channels into joint rotation.
 *
 * Joints: `earL`, `earR`, `tail`, `jaw` (and the head pivot) are real pivots on
 * the rig, so a behavior or an app can move any of them. A behavior writes a
 * REQUEST (`userData.pose`); the driver composes that with the channel offset
 * and the idle sway, so channels and behaviors never fight.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { registerAtomDrawer } from '../../../adapters/three/rig/atomDrawers.ts';
import type { RigBuildContext } from '../../../adapters/three/rig/atomDrawers.ts';
import { createTaperedTubeGeometry } from '../../../adapters/three/rig/parts/body.ts';
import { createShellFur } from '../../../adapters/three/rig/parts/shellFur.ts';
import type { ResolvedAvatarDefinition } from '../../../core/define/resolveAvatar.ts';
import { FLUFFIES_BODY_CENTER_Y } from '../fluffies.atoms.ts';
import { FLUFFIES_EARS_CHANNEL, FLUFFIES_SPEECH_CHANNEL, FLUFFIES_TAIL_CHANNEL } from '../fluffies.channels.ts';
import { getSpecies, resolveParts, silhouetteOf } from '../fluffies.parts.ts';

const CY = FLUFFIES_BODY_CENTER_Y;
/** Field space (feet at −1) → body space (feet at 0). */
const Y = (fieldY: number) => fieldY + CY;

type Vec3 = [number, number, number];

/** A joint request written by a behavior, composed by the driver. */
interface JointRequest {
  pose?: { x: number; y: number; z: number };
  rest?: { x: number; y: number; z: number };
  side?: -1 | 1;
}

const joint = (o: THREE.Object3D): JointRequest => (o.userData as JointRequest);

function smoothMaterial(color: string, roughness = 0.5, clearcoat = 0.3): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness: 0,
    clearcoat,
    clearcoatRoughness: 0.35,
    sheen: 0.2,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color(1, 1, 1), 0.4),
  });
}

function ball(rx: number, ry: number, rz: number, w = 28, h = 18): THREE.BufferGeometry {
  return new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz);
}

interface Furred {
  group: THREE.Group;
  update(d: ResolvedAvatarDefinition, time: number, rev?: number): void;
}

/** A furred part: shell fur in the family's plush style (fewer shells than the body). */
function furred(geo: THREE.BufferGeometry, def: ResolvedAvatarDefinition, pile = 1): Furred {
  const fur = createShellFur(geo, def, { pile, maxShells: 12 });
  return { group: fur.group, update: fur.update };
}

/** Body-space surface point + normal at (x, fieldY). */
function surface(ctx: RigBuildContext, x: number, fieldY: number): { p: THREE.Vector3; n: THREE.Vector3 } {
  const p = new THREE.Vector3();
  const n = new THREE.Vector3(0, 0, 1);
  const ok = ctx.surfaceAt?.(x, Y(fieldY), p, n);
  if (!ok) p.set(x, Y(fieldY), 0.4);
  return { p, n };
}

/** Build every part of the current species into the rig. */
function buildParts(ctx: RigBuildContext): void {
  const def = ctx.def;
  const species = getSpecies(def.species);
  const parts = resolveParts(species, def.parts);
  const sil = silhouetteOf(species, parts.body, parts.head);
  const pal = species.palette;

  const hrx = sil.headR * sil.headW;
  const hry = sil.headR * sil.headH;
  const hrz = sil.headR * sil.headD;

  const furs: Furred[] = [];
  const furMesh = (geo: THREE.BufferGeometry, pile = 1, tint?: string): THREE.Group => {
    const d = tint ? ({ ...def, body: { ...def.body, color: tint } } as ResolvedAvatarDefinition) : def;
    const f = furred(geo, d, pile);
    furs.push(f);
    return f.group;
  };

  // the head pivot turns the head parts about the head centre
  ctx.head.position.set(0, Y(sil.headY), 0);
  const head = ctx.head;

  const addJoint = (name: string, parent: THREE.Object3D, pos: Vec3, rest: Vec3 = [0, 0, 0]): THREE.Group => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(pos[0], pos[1] - (parent === head ? sil.headY : 0) + (parent === head ? 0 : 0), pos[2]);
    // positions are given in field space; convert per parent
    if (parent === head) g.position.set(pos[0], pos[1] - sil.headY, pos[2]);
    else g.position.set(pos[0], Y(pos[1]), pos[2]);
    g.rotation.set(rest[0], rest[1], rest[2]);
    joint(g).rest = { x: rest[0], y: rest[1], z: rest[2] };
    parent.add(g);
    ctx.pivots[name] = g;
    return g;
  };

  // ---------------------------------------------------------------- ears
  if (parts.ears !== 'none') {
    for (const side of [-1, 1] as const) {
      const restZ = side * -0.3;
      const pivot = addJoint(side < 0 ? 'earL' : 'earR', head, [side * hrx * 0.8, sil.headY + hry * 0.52, -hrz * 0.06], [0, 0, restZ]);
      joint(pivot).side = side;
      if (parts.ears === 'round') {
        pivot.add(furMesh(ball(0.155, 0.175, 0.07), 1));
      } else if (parts.ears === 'side') {
        pivot.position.set(side * hrx * 0.98, hry * 0.1, 0);
        pivot.rotation.z = side * -1.0;
        joint(pivot).rest = { x: 0, y: 0, z: side * -1.0 };
        pivot.add(furMesh(ball(0.2, 0.1, 0.075), 1));
      } else {
        // long: a tapered ear standing up with a soft tuft
        pivot.position.set(side * hrx * 0.44, hry * 0.78, 0);
        pivot.rotation.z = side * -0.16;
        joint(pivot).rest = { x: 0, y: 0, z: side * -0.16 };
        pivot.add(furMesh(createTaperedTubeGeometry([[0, 0, 0], [side * 0.03, 0.15, 0], [side * 0.08, 0.3, 0.01]], 0.075, 0.42), 1));
      }
    }
  }

  // ---------------------------------------------------------------- horns
  if (parts.horns === 'calf') {
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(
        createTaperedTubeGeometry([[0, 0, 0], [side * 0.06, 0.14, 0.02], [side * 0.15, 0.26, 0.05]], 0.052, 0.62),
        smoothMaterial(pal.accent2, 0.42, 0.35),
      );
      horn.position.set(side * hrx * 0.58, hry * 0.55, 0.02);
      head.add(horn);
    }
  }

  // ---------------------------------------------------------------- crest
  if (parts.crest !== 'none') {
    const topY = sil.headY + hry * 0.92;
    if (parts.crest === 'tuft') {
      for (let i = 0; i < 3; i++) {
        const a = (i - 1) * 0.5;
        const tuft = furMesh(
          createTaperedTubeGeometry([[0, 0, 0], [Math.sin(a) * 0.05, 0.1, Math.cos(a) * 0.03], [Math.sin(a) * 0.1, 0.19, Math.cos(a) * 0.06]], 0.055, 0.55),
          1.1,
        );
        tuft.position.set(0, topY - 0.02, 0.02);
        tuft.rotation.z = a * 0.5;
        head.add(tuft);
      }
    } else if (parts.crest === 'forelock') {
      const lock = furMesh(
        createTaperedTubeGeometry([[0, 0, 0], [0.02, -0.06, 0.12], [0.01, -0.2, 0.26]], 0.095, 0.5),
        1.1,
        pal.accent2,
      );
      lock.position.set(0, topY + 0.02, hrz * 0.12);
      head.add(lock);
    } else if (parts.crest === 'spike') {
      const spike = furMesh(createTaperedTubeGeometry([[0, 0, 0], [0.01, 0.1, 0.02], [0.02, 0.17, 0.05]], 0.05, 0.75), 0.9);
      spike.position.set(0, topY - 0.01, 0);
      head.add(spike);
    } else {
      for (let i = 0; i < 3; i++) {
        const a = (i - 1) * 0.42;
        const feather = furMesh(createTaperedTubeGeometry([[0, 0, 0], [Math.sin(a) * 0.04, 0.12, 0.02], [Math.sin(a) * 0.08, 0.22, 0.04]], 0.032, 0.7), 0.9);
        feather.position.set(0, topY - 0.01, 0);
        feather.rotation.z = a * 0.8;
        head.add(feather);
      }
    }
  }

  // ---------------------------------------------------------------- muzzle / beak
  const face = surface(ctx, 0, sil.muzzleY);
  const faceLocal = new THREE.Vector3(face.p.x, face.p.y - Y(sil.headY), face.p.z);
  const beak = parts.nose === 'bill-duck' || parts.nose.startsWith('beak');

  if (parts.nose === 'snout') {
    const nose = new THREE.Mesh(ball(0.055, 0.042, 0.042), smoothMaterial(pal.accent, 0.3, 0.6));
    nose.position.copy(faceLocal).add(new THREE.Vector3(0, 0.02, 0.01));
    head.add(nose);
  } else if (parts.nose === 'muzzle') {
    const pad = new THREE.Mesh(ball(0.17, 0.115, 0.055), smoothMaterial(pal.accent2, 0.55, 0.2));
    pad.position.copy(faceLocal).add(new THREE.Vector3(0, 0.0, 0.012));
    head.add(pad);
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(ball(0.019, 0.024, 0.012), smoothMaterial(pal.accent, 0.4, 0.3));
      nostril.position.copy(faceLocal).add(new THREE.Vector3(side * 0.055, 0.025, 0.055));
      head.add(nostril);
    }
  } else if (parts.nose === 'bill-duck') {
    const upper = new THREE.Mesh(new RoundedBoxGeometry(0.23, 0.058, 0.2, 3, 0.026), smoothMaterial(pal.accent, 0.42, 0.45));
    upper.position.copy(faceLocal).add(new THREE.Vector3(0, 0.0, 0.06));
    head.add(upper);
  } else if (parts.nose === 'beak-penguin' || parts.nose === 'beak-bird') {
    const long = parts.nose === 'beak-penguin';
    const upper = new THREE.Mesh(new THREE.ConeGeometry(long ? 0.072 : 0.055, long ? 0.22 : 0.16, 22).rotateX(Math.PI / 2), smoothMaterial(pal.accent, 0.4, 0.4));
    upper.position.copy(faceLocal).add(new THREE.Vector3(0, 0.01, long ? 0.1 : 0.07));
    head.add(upper);
  }

  // the lower bill / jaw: its own joint, opened by the speech driver
  if (beak) {
    const jaw = addJoint('jaw', head, [0, sil.muzzleY - 0.03, face.p.z - 0.02]);
    const lower =
      parts.nose === 'bill-duck'
        ? new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.038, 0.17, 3, 0.018), smoothMaterial(pal.accent2, 0.45, 0.4))
        : new THREE.Mesh(new THREE.ConeGeometry(parts.nose === 'beak-penguin' ? 0.058 : 0.042, parts.nose === 'beak-penguin' ? 0.18 : 0.13, 20).rotateX(Math.PI / 2), smoothMaterial(pal.accent2, 0.45, 0.4));
    lower.position.set(0, -0.02, parts.nose === 'bill-duck' ? 0.08 : 0.08);
    jaw.add(lower);
  }

  // ---------------------------------------------------------------- arms
  // a short plush arm from the shoulder with a lighter paw tip, on its own pivot
  const armKind = parts.arms;
  const ARM = {
    paws: { len: 0.34, r0: 0.16, r1: 0.13, tip: 0.15, out: 0.54, tipColor: pal.belly },
    forelegs: { len: 0.34, r0: 0.155, r1: 0.125, tip: 0.13, out: 0.6, tipColor: pal.accent2 },
    flippers: { len: 0.3, r0: 0.16, r1: 0.09, tip: 0.1, out: 0.56, tipColor: pal.fur },
    wings: { len: 0.36, r0: 0.12, r1: 0.07, tip: 0.08, out: 0.54, tipColor: pal.accent2 },
  } as const;
  const armSpec = ARM[armKind as keyof typeof ARM] ?? ARM.paws;

  for (const side of [-1, 1] as const) {
    const shoulder = addJoint(side < 0 ? 'armL' : 'armR', ctx.procedural, [side * armSpec.out, sil.chestY + 0.02, 0.2], [0, 0, side * -0.06]);
    joint(shoulder).side = side;
    // a plush arm that hangs with a bend: thick at the shoulder, tapering to a rounded paw
    // two capsule segments with a bend at the elbow: a hanging arm with a paw
    const bend = side * 0.02;
    const upperLen = armSpec.len * 0.58;
    const upper = furMesh(new THREE.CapsuleGeometry(armSpec.r0, upperLen, 10, 20).translate(0, -upperLen / 2, 0), 1.1);
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.set(bend, -upperLen, 0.015);
    elbow.rotation.x = -0.4;
    shoulder.add(elbow);
    const foreLen = armSpec.len * 0.5;
    elbow.add(furMesh(new THREE.CapsuleGeometry(armSpec.r1, foreLen, 10, 20).translate(0, -foreLen / 2, 0), 1.1));
    const tip = furMesh(ball(armSpec.tip, armSpec.tip * 0.95, armSpec.tip * 1.05), 1.1, armSpec.tipColor);
    tip.position.set(0, -foreLen - armSpec.tip * 0.35, 0.015);
    elbow.add(tip);
  }

  // ---------------------------------------------------------------- tufts
  // clumps of pile that break the silhouette: the reference's plush is ragged at
  // the crown, the cheeks and the belly edge, not a smooth egg
  const tuft = (x: number, fieldY: number, len: number, rad: number, onHead: boolean) => {
    const s = surface(ctx, x, fieldY);
    const dir = new THREE.Vector3(s.n.x, s.n.y, s.n.z);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    dir.normalize();
    const g = furMesh(createTaperedTubeGeometry([[0, 0, 0], [0.01, len * 0.55, 0.012], [0.02, len, 0.03]], rad, 0.42), 1.2);
    g.position.set(s.p.x, s.p.y - (onHead ? Y(sil.headY) : 0), s.p.z);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.rotateX(-0.55);
    (onHead ? head : ctx.procedural).add(g);
  };
  for (const fx of [-0.62, -0.32, 0, 0.32, 0.62]) {
    const x = fx * hrx;
    const y = sil.headY + hry * Math.sqrt(Math.max(0, 1 - fx * fx)) - 0.02;
    tuft(x, y, 0.045, 0.08, true);
  }
  for (const side of [-1, 1] as const) {
    for (const yy of [sil.chestY - 0.12, sil.bellyY, sil.bellyY + 0.16]) tuft(side * sil.bellyR * 0.98, yy, 0.065, 0.06, false);
  }

  // ---------------------------------------------------------------- blush
  // two soft rosy patches under the outer corner of each eye (airbrushed on the pile)
  for (const side of [-1, 1] as const) {
    const cheek = surface(ctx, side * sil.cheekX * 0.82, sil.cheekY - 0.05);
    const patch = new THREE.Mesh(
      ball(0.07, 0.045, 0.012, 24, 14),
      new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#e8836f'), roughness: 0.95, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false }),
    );
    patch.position.set(cheek.p.x, cheek.p.y, cheek.p.z + 0.03);
    patch.renderOrder = 3;
    ctx.procedural.add(patch);
  }

  // ---------------------------------------------------------------- feet
  for (const side of [-1, 1] as const) {
    const x = side * sil.legX;
    const baseY = Y(sil.legBottom);
    if (parts.feet === 'paws') {
      const paw = furMesh(new RoundedBoxGeometry(0.21, 0.12, 0.27, 4, 0.055), 1);
      paw.position.set(x, baseY + 0.05, 0.06);
      ctx.procedural.add(paw);
    } else if (parts.feet === 'hooves') {
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.13, 24), smoothMaterial(pal.accent, 0.42, 0.35));
      hoof.position.set(x, baseY + 0.055, 0.025);
      ctx.procedural.add(hoof);
      const cuff = furMesh(ball(0.15, 0.06, 0.15), 1);
      cuff.position.set(x, baseY + 0.14, 0.02);
      ctx.procedural.add(cuff);
    } else if (parts.feet === 'webbed') {
      const foot = new THREE.Mesh(ball(0.17, 0.035, 0.21), smoothMaterial(pal.accent, 0.45, 0.35));
      foot.position.set(x, baseY + 0.028, 0.08);
      ctx.procedural.add(foot);
      for (let i = -1; i <= 1; i++) {
        const toe = new THREE.Mesh(ball(0.035, 0.026, 0.075), smoothMaterial(pal.accent, 0.45, 0.35));
        toe.position.set(x + i * 0.075, baseY + 0.03, 0.19);
        ctx.procedural.add(toe);
      }
    } else {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.13, 16), smoothMaterial(pal.accent2, 0.5, 0.3));
      leg.position.set(x, baseY + 0.06, 0.03);
      ctx.procedural.add(leg);
      for (let i = -1; i <= 1; i++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 10).rotateX(Math.PI / 2), smoothMaterial(pal.accent, 0.5, 0.3));
        claw.position.set(x + i * 0.045, baseY + 0.03, 0.12);
        ctx.procedural.add(claw);
      }
    }
  }

  // ---------------------------------------------------------------- tail
  if (parts.tail !== 'none') {
    const backZ = -(sil.bellyR * sil.torsoD + 0.02);
    const tail = addJoint('tail', ctx.procedural, [0, sil.bottomY + 0.26, backZ]);
    if (parts.tail === 'nub') {
      tail.add(furMesh(ball(0.1, 0.1, 0.09), 1));
    } else if (parts.tail === 'stub') {
      tail.add(furMesh(ball(0.115, 0.075, 0.12), 1));
    } else if (parts.tail === 'plume') {
      tail.add(furMesh(createTaperedTubeGeometry([[0, 0, 0], [0, -0.16, -0.06], [0, -0.34, -0.1]], 0.085, 0.5), 1.1, pal.accent2));
    } else {
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * 0.3;
        const feather = furMesh(
          createTaperedTubeGeometry([[0, 0, 0], [Math.sin(a) * 0.1, 0.06, -0.16], [Math.sin(a) * 0.18, 0.1, -0.3]], 0.045, 0.5),
          0.9,
          i % 2 ? pal.accent2 : undefined,
        );
        feather.rotation.z = a * 0.4;
        tail.add(feather);
      }
    }
  }

  // ---------------------------------------------------------------- drivers
  const fursByRef = furs;
  const mouthBase = (() => {
    const m = def.mouth;
    return m && typeof m === 'object' ? (m.open ?? 0.08) : 0.08;
  })();
  let lastOpen = mouthBase;
  let talking = false;
  let restShape = 'smile';
  let base = mouthBase;
  let t = 0;

  ctx.updaters.push((frame) => {
    t += frame.dt;
    for (const f of fursByRef) f.update(frame.definition, frame.time, frame.revision);

    const ch = frame.channels;
    const amp = Math.max(0, Math.min(1, ch?.value(FLUFFIES_SPEECH_CHANNEL) ?? 0));
    const earMood = Math.max(-1, Math.min(1, ch?.value(FLUFFIES_EARS_CHANNEL) ?? 0));
    const tailMood = Math.max(-1, Math.min(1, ch?.value(FLUFFIES_TAIL_CHANNEL) ?? 0));

    // talking: the mouth opens with the amplitude (the beak's lower bill swings instead)
    const m = frame.definition.mouth;
    if (m && typeof m === 'object') {
      if (Math.abs((m.open ?? 0) - lastOpen) > 1e-6) base = m.open ?? 0; // someone else moved the slider
      // the resting mouth is a closed line; talking needs an open shape for `open` to mean anything
      if (amp > 0.02 && !talking) {
        talking = true;
        restShape = m.shape ?? 'smile';
        m.shape = 'grin';
      } else if (amp <= 0.02 && talking) {
        talking = false;
        m.shape = restShape;
      }
      const target = amp > 0.02 ? base + (1 - base) * amp : base;
      m.open = target;
      lastOpen = target;
    }

    const compose = (name: string, channelOffset: Vec3, idle: Vec3) => {
      const j = ctx.pivots[name];
      if (!j) return;
      const r = joint(j).rest ?? { x: 0, y: 0, z: 0 };
      const p = joint(j).pose ?? { x: 0, y: 0, z: 0 };
      j.rotation.set(r.x + p.x + channelOffset[0] + idle[0], r.y + p.y + channelOffset[1] + idle[1], r.z + p.z + channelOffset[2] + idle[2]);
    };

    // ears: mood droops / perks them, plus a slow idle sway
    const earSway = Math.sin(t * 1.3) * 0.02;
    compose('earL', [0, 0, -0.45 * earMood + 0.06], [0, 0, earSway]);
    compose('earR', [0, 0, 0.45 * earMood - 0.06], [0, 0, -earSway]);
    // tail: mood lifts and quickens the wag
    const wag = Math.sin(t * (2.2 + 1.6 * Math.max(0, tailMood))) * (0.05 + 0.14 * Math.abs(tailMood));
    compose('tail', [0.25 * tailMood, wag, 0], [0, 0, 0]);
    // arms: the mood lifts them a little, and a behavior can request a pose
    compose('armL', [0, 0, -0.18 * tailMood], [0, 0, 0.015 * Math.sin(t * 1.1)]);
    compose('armR', [0, 0, 0.18 * tailMood], [0, 0, -0.015 * Math.sin(t * 1.1)]);
    // jaw: the beak opens with speech
    if (ctx.pivots.jaw) {
      const j = ctx.pivots.jaw;
      const r = joint(j).rest ?? { x: 0, y: 0, z: 0 };
      const p = joint(j).pose ?? { x: 0, y: 0, z: 0 };
      j.rotation.set(r.x + p.x + 0.42 * amp, r.y + p.y, r.z + p.z);
    }
  });
}

let done = false;
/** Register the family's part drawer (idempotent). */
export function registerFluffiesParts(): void {
  if (done) return;
  done = true;
  registerAtomDrawer({ kind: 'fluffies:parts', build: buildParts });
}
