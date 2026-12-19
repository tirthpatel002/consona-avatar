/**
 * Fluffies fur: dense, short plush pile over the whole skin (the renders are
 * sherpa-like plush, not knit), with the belly / face markings carried by the
 * `furTint` attribute the SDF body writes.
 */
import { configureFurShells } from '../../core/plugins/fur.schema.ts';
import type { AvatarFurOptions } from '../../core/plugins/fur.schema.ts';
import { configurePlushDefaults } from '../../core/plugins/plush.schema.ts';
import type { ShellFurParams } from '../../core/plugins/plush.schema.ts';
import { FLUFFIES_FAMILY } from './fluffies.family.ts';

/** Dense short pile: the fur length is small, the strand count is high. */
export const FLUFFIES_FUR: Required<AvatarFurOptions> = {
  length: 0.038,
  shells: 26,
  knit: false,
  bumpScale: 1,
  strandRepeat: [36, 22],
  rootShade: 0.42,
  pattern: '',
  patternRepeat: [28, 16],
  patternShade: 0,
  density: 1,
  droop: 2.2,
  regions: [],
};

export const FLUFFIES_FUR_LENGTH_BOOST = 1.1;
export const FLUFFIES_FUR_DENSITY_BOOST = 1.7;

/** Plush shell look: many short shells, tight clumps, a soft rim. */
export const FLUFFIES_PLUSH: Partial<ShellFurParams> = {
  shells: 28,
  strandDensity: 132,
  clumpScale: 13,
  clumping: 0.62,
  taper: 0.3,
  lean: 0.65,
  wiggle: 0.008,
  rootShade: 0.44,
  sheen: 0.18,
  rim: 0.22,
  mottle: 0.1,
  mottleScale: 2.6,
  strandVariation: 0.14,
  tintSoftness: 0.55,
  tintHeight: -0.32,
};

let done = false;
/** Install the family's fur + plush look (idempotent). */
export function installFluffiesFur(): void {
  if (done) return;
  done = true;
  configureFurShells(FLUFFIES_FAMILY, { defaults: FLUFFIES_FUR, lengthBoost: FLUFFIES_FUR_LENGTH_BOOST, densityBoost: FLUFFIES_FUR_DENSITY_BOOST });
  configurePlushDefaults(FLUFFIES_FAMILY, FLUFFIES_PLUSH);
}
installFluffiesFur();
