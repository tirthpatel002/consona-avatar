/**
 * Fluffies eyes, mouth and soft body defaults.
 *
 * Eyes: one glossy amber bead per side — the blueprint's "oversized, glossy,
 * glass-like beads" with golden-amber irises and a dark pupil — embedded in the
 * fur with a dark outline rim, so the plush reads as a toy with glass eyes.
 * Mouth: a soft upturned line that opens while the avatar talks.
 */
import { registerAvatarFamilyDefaults } from '../../core/define/familyDefaults.ts';
import { installDefaultMouthShapes, registerMouthDefaults } from '../../core/face/mouth.ts';
import type { ResolvedMouthOptions } from '../../core/face/mouth.ts';
import type { ResolvedEyesOptions } from '../../core/face/eyes.ts';
import { installDefaultEyePoses, installDefaultEyeShapes } from '../../core/face/eyes.ts';
import { installFacePresets } from '../../core/face/facePresets.ts';
import type { AvatarJellyOptions } from '../../core/types/AvatarDefinition.ts';
import { FLUFFIES_FAMILIES, FLUFFIES_FAMILY } from './fluffies.family.ts';

/** Amber bead: round, glossy, dark pupil, a thick dark rim. */
export const FLUFFIES_EYES: ResolvedEyesOptions = {
  shape: 'sphere',
  spacing: 0.64,
  size: 0.18,
  height: 0,
  depth: 0.45,
  lid: 0,
  color: '#a86a1c',
  outline: '#6b4620',
  outlineWidth: 0.04,
  pupil: true,
  pupilStyle: 'fill',
  pupilSize: 0.62,
  pupilColor: '#14100c',
  irisGradient: { center: '#c9902f', edge: '#5a3410', top: '#2b1a06', topFrom: 0.2 },
  tint: false,
};

/** Plush "soft toy" body: a slow, weighty wobble. */
export const FLUFFIES_JELLY: Required<AvatarJellyOptions> = { stiffness: 118, damping: 0.2, amount: 0.95, idle: 0.34, poke: 1.05 };

/** Mouth: a soft line under the eyes, opening to talk. */
export const FLUFFIES_MOUTH: ResolvedMouthOptions = { shape: 'grin', width: 0.2, curve: 1, open: 0.12, color: 'auto', height: -0.24 };

let done = false;
/** Register the family's eye / jelly / mouth defaults (idempotent). */
export function installFluffiesDefaults(): void {
  if (done) return;
  done = true;
  installDefaultEyeShapes();
  installDefaultEyePoses();
  installDefaultMouthShapes();
  installFacePresets(FLUFFIES_FAMILIES);
  for (const f of FLUFFIES_FAMILIES) {
    registerAvatarFamilyDefaults(f, { eyes: FLUFFIES_EYES, jelly: FLUFFIES_JELLY });
    registerMouthDefaults(f, FLUFFIES_MOUTH);
  }
  // the family id is a single string; keep the loop honest if more families are ever added
  void FLUFFIES_FAMILY;
}
installFluffiesDefaults();
