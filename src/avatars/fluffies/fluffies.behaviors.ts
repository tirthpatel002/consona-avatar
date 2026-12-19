/**
 * Fluffies behaviors — the family's own motions on top of the shared defaults.
 *
 * The part joints (`earL`, `earR`, `tail`, `jaw`, `headPivot`) live on the rig's
 * `pivots`; a behavior writes them every frame and resets them on exit, so any
 * part can be driven by a behavior, by the `ears` / `tail` channels, or by both.
 */
import { defineBehavior } from '../../core/animation/behaviors.ts';
import { registerBehavior } from '../../core/animation/behaviors.ts';
import type { AvatarRig } from '../../core/types/AvatarDefinition.ts';
import { FLUFFIES_FAMILY } from './fluffies.family.ts';

interface Joint {
  rotation: { x: number; y: number; z: number };
  position?: { x: number; y: number; z: number };
  userData?: { pose?: { x: number; y: number; z: number } };
}

const joints = (rig: AvatarRig): Record<string, Joint> => (rig as unknown as { pivots?: Record<string, Joint> }).pivots ?? {};

/**
 * Behaviors do not write joint rotations: they write a REQUEST (`userData.pose`)
 * that the part driver composes with the channel offsets and the idle sway, so
 * a channel and a behavior never overwrite each other.
 */
const set = (rig: AvatarRig, name: string, x: number, y = 0, z = 0): void => {
  const j = joints(rig)[name];
  if (!j) return;
  j.userData = { ...(j.userData ?? {}), pose: { x, y, z } };
};

const reset = (rig: AvatarRig): void => {
  for (const name of ['earL', 'earR', 'tail', 'jaw']) {
    const j = joints(rig)[name];
    if (j?.userData) delete j.userData.pose;
  }
};

/** Talking: a small bob, a nod on each phrase, ears and tail keeping time. */
export const fluffiesTalk = defineBehavior({
  name: 'talk',
  duration: Infinity,
  gaze: 0.5,
  params: {
    energy: { kind: 'number', label: 'Energy', default: 1, min: 0.2, max: 2, step: 0.1 },
  },
  update({ rig, pose, t, params }) {
    const e = Number(params.energy ?? 1);
    pose.y(Math.sin(t * 9.2) * 0.006 * e);
    pose.body(0.02 * Math.sin(t * 1.7), 0.05 * Math.sin(t * 1.1), 0.02 * Math.sin(t * 2.3));
    pose.head(0.045 * Math.sin(t * 6.4) * e, 0.05 * Math.sin(t * 1.6), 0.03 * Math.sin(t * 3.1));
    set(rig, 'earL', 0.1 * Math.sin(t * 5.5), 0, 0.06 + 0.05 * Math.sin(t * 5.1));
    set(rig, 'earR', 0.1 * Math.sin(t * 5.5 + 0.7), 0, -0.06 - 0.05 * Math.sin(t * 5.1 + 0.7));
    set(rig, 'tail', 0, 0.22 * Math.sin(t * 4.6), 0);
  },
  exit({ rig }) {
    reset(rig);
  },
});

/** Ears flick: a quick double twitch, both sides slightly out of step. */
export const fluffiesEarFlick = defineBehavior({
  name: 'ear-flick',
  duration: 0.7,
  end: 'rest',
  update({ rig, t, duration }) {
    const k = Math.max(0, 1 - t / duration);
    const w = Math.sin(t * 34) * k * k;
    set(rig, 'earL', 0.35 * w, 0, 0.2 * w);
    set(rig, 'earR', 0.35 * Math.sin(t * 34 + 1.1) * k * k, 0, -0.2 * Math.sin(t * 34 + 1.1) * k * k);
  },
  exit({ rig }) {
    reset(rig);
  },
});

/** Tail wag: a happy, widening wag that settles. */
export const fluffiesTailWag = defineBehavior({
  name: 'tail-wag',
  duration: 1.8,
  end: 'rest',
  params: { speed: { kind: 'number', label: 'Speed', default: 1, min: 0.3, max: 3, step: 0.1 } },
  update({ rig, pose, t, duration, params }) {
    const speed = Number(params.speed ?? 1);
    const k = Math.sin(Math.min(1, t / duration) * Math.PI);
    pose.y(Math.abs(Math.sin(t * 6 * speed)) * 0.012 * k);
    set(rig, 'tail', 0, Math.sin(t * 9 * speed) * 0.5 * k, 0);
  },
  exit({ rig }) {
    reset(rig);
  },
});

/** Listening: head cocked, ears up, a slow breath. */
export const fluffiesListen = defineBehavior({
  name: 'listen',
  duration: Infinity,
  gaze: 0.7,
  update({ rig, pose, t }) {
    pose.head(0.02, 0.12, 0.13);
    pose.body(0, 0.03, 0.02 + 0.008 * Math.sin(t * 1.4));
    set(rig, 'earL', -0.12 + 0.02 * Math.sin(t * 2.1), 0, 0.16);
    set(rig, 'earR', -0.12 + 0.02 * Math.sin(t * 2.1 + 0.5), 0, -0.16);
    set(rig, 'tail', 0, 0.05 * Math.sin(t * 1.2), 0);
  },
  exit({ rig }) {
    reset(rig);
  },
});

/** Hop: the shared `jump` with a plush squash and a little ear lag. */
export const fluffiesHop = defineBehavior({
  name: 'hop',
  duration: 0.9,
  end: 'rest',
  params: { height: { kind: 'number', label: 'Height', default: 1, min: 0.2, max: 2, step: 0.1 } },
  update({ rig, pose, t, duration, params }) {
    const h = Number(params.height ?? 1);
    const k = t / duration;
    const up = Math.sin(Math.min(1, k) * Math.PI);
    pose.y(up * 0.16 * h);
    pose.scale(1 - up * 0.04, 1 + up * 0.06, 1 - up * 0.04);
    pose.body(-up * 0.1, 0, 0);
    set(rig, 'earL', -up * 0.35, 0, 0.1 * up);
    set(rig, 'earR', -up * 0.35, 0, -0.1 * up);
    set(rig, 'tail', up * 0.25, 0, 0);
  },
  exit({ rig }) {
    reset(rig);
  },
});

/** Every family behavior, in the order a picker should show them. */
export const fluffiesBehaviors = [fluffiesTalk, fluffiesListen, fluffiesEarFlick, fluffiesTailWag, fluffiesHop];

let done = false;
/** Register the family behaviors (idempotent). */
export function installFluffiesBehaviors(): void {
  if (done) return;
  done = true;
  for (const b of fluffiesBehaviors) registerBehavior(b, FLUFFIES_FAMILY);
}
installFluffiesBehaviors();
