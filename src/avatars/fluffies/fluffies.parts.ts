/**
 * The Fluffies part system — data only (no `three`, no renderer).
 *
 * A Fluffy is assembled from swappable parts, one per slot. Every slot has a
 * small catalog of parts; a species is a palette + body proportions + one part
 * id per slot. Swapping a head, an ear set, a tail or a pair of wings is a data
 * change (`parts: { ears: 'round' }`), never new code, and the studio exposes
 * every slot as an atom.
 *
 * Slots:
 *   body   silhouette proportions (the "Chubby Egg" torso + head + leg stubs)
 *   head   head shape proportions
 *   ears   ears (or none)
 *   horns  horns (or none)
 *   crest  tuft / forelock / feather crest on the crown (or none)
 *   eyes   the amber bead eye (shape + size)
 *   nose   muzzle form: a soft snout nose, or a beak
 *   mouth  the mouth form (decals) or a jaw (birds)
 *   arms   upper limbs: plush paws, forelegs, flipper wings, feather wings
 *   feet   lower limbs: padded paws, hooves, webbed feet, talons
 *   tail   the small tail
 *   belly  the lighter belly / face marking (fur secondary colour mask)
 */

/** Body silhouette parameters (the SDF field, field space: feet at y = -1). */
export interface FluffiesBodyParams {
  /** Head: radius + width/height/depth multipliers, centre height. */
  headR: number;
  headW: number;
  headH: number;
  headD: number;
  headY: number;
  /** Crown flatness 0..1 (a flatter, softer top). */
  crown: number;
  /** Torso: chest radius at `chestY`, belly radius at `bellyY`, bottom at `bottomY`. */
  chestR: number;
  chestY: number;
  bellyR: number;
  bellyY: number;
  bottomR: number;
  bottomY: number;
  /** Torso depth multiplier (1 = round). */
  torsoD: number;
  /** Leg stubs: spread, radius, top (where they leave the belly) and bottom. */
  legX: number;
  legR: number;
  legTop: number;
  legBottom: number;
  /** Muzzle bulge: centre height, radius, width scale, how far it stands out. 0 radius = none. */
  muzzleY: number;
  muzzleR: number;
  muzzleW: number;
  muzzleOut: number;
  /** Cheek bulges (chubby cheeks): radius, x offset, y. */
  cheekR: number;
  cheekX: number;
  cheekY: number;
  /** Brow ridges over the eyes: radius, x offset, y (0 = smooth forehead). */
  browR: number;
  browX: number;
  browY: number;
  /** The brow shelf: fur that overhangs the eye. Radius, how far its front stands past the face, and the height of its flat underside (0 = no shelf). */
  browShelfR: number;
  browFront: number;
  browLip: number;
  /** The bridge of the snout, from between the eyes down to the nose (0 = none). */
  bridgeR: number;
  /** Chin below the mouth (0 = none). */
  chinR: number;
  /** Eye sockets: a shallow dent the eye sits in (0 = eyes on the surface). */
  socketR: number;
  /** How softly parts blend into each other (body units). */
  blend: number;
}

/** A lighter marking on the fur (belly patch, face panel, blaze, muzzle). */
export interface FluffiesMarking {
  /** Centre (x, y) in field space. */
  at: [number, number];
  /** Half-extents (x, y) in field space. */
  radii: [number, number];
  /** Only the front of the body (normal.z above this). 0 = everywhere. */
  front?: number;
  /** Edge softness 0..1 of the radii (default 0.25). */
  soft?: number;
}

export type FluffiesSlot = 'body' | 'head' | 'ears' | 'horns' | 'crest' | 'eyes' | 'nose' | 'mouth' | 'arms' | 'feet' | 'tail' | 'belly';

/** One part id per slot. Every slot is optional: `resolveParts` fills the species defaults. */
export type FluffiesParts = Partial<Record<FluffiesSlot, string>>;

/** A part in a slot catalog: id, display name and what it changes. */
export interface FluffiesPartOption {
  id: string;
  name: string;
  /** Short description for the picker. */
  description?: string;
}

export interface FluffiesSpecies {
  id: string;
  name: string;
  /** One line for the picker. */
  tagline?: string;
  /** Fur / belly / accent (beak, hooves, nose, pads) / secondary accent colours. */
  palette: { fur: string; belly: string; accent: string; accent2: string };
  /** Silhouette proportions. */
  body: FluffiesBodyParams;
  /** Head proportions (merged over `body`'s head fields). */
  head?: Partial<FluffiesBodyParams>;
  /** One part id per slot. */
  parts: Required<Omit<FluffiesParts, 'body' | 'head'>> & { body: string; head: string };
  /** Lighter markings painted into the fur's secondary colour. */
  markings: FluffiesMarking[];
  /** Fur regions that are cut shorter (face, muzzle) — ellipsoids in body space. */
  shortFur?: { at: [number, number, number]; radii: [number, number, number]; length?: number; lighten?: number }[];
  /** Eye placement (body units, y relative to the body centre) + size. */
  anchor: { y: number; width: number; height: number };
  /** Eye size / spacing overrides for the amber bead. */
  eye?: { size?: number; spacing?: number; depth?: number; outlineWidth?: number };
  /** Mouth overrides (width, height below the eye anchor, shape). */
  mouth?: { shape?: string; width?: number; height?: number; open?: number };
  /** Fur length scale for this species (1 = the family default). */
  furLength?: number;
  /** Extra fur droop (shaggy vs. dense short pile). */
  droop?: number;
}

/** The part catalogs, one list per slot (the studio's pickers read these). */
export const FLUFFIES_PART_CATALOG: Record<FluffiesSlot, FluffiesPartOption[]> = {
  body: [
    { id: 'chubby-egg', name: 'Chubby Egg', description: 'The family silhouette: big head, plump low belly, no neck' },
  ],
  head: [
    { id: 'round', name: 'Round', description: 'The blueprint head' },
    { id: 'wide', name: 'Wide', description: 'Wider cheeks, a broader brow' },
    { id: 'tall', name: 'Tall', description: 'A taller, egg-shaped head' },
  ],
  ears: [
    { id: 'round', name: 'Round ears', description: 'Bear: round, soft, set high' },
    { id: 'side', name: 'Side flaps', description: 'Calf: soft flaps to the side' },
    { id: 'long', name: 'Long ears', description: 'Horse: long, upright, tufted' },
    { id: 'none', name: 'None', description: 'Birds' },
  ],
  horns: [
    { id: 'none', name: 'None' },
    { id: 'calf', name: 'Calf horns', description: 'Short, curved, cream' },
  ],
  crest: [
    { id: 'none', name: 'None' },
    { id: 'tuft', name: 'Tuft', description: 'A small tuft of fur on the crown' },
    { id: 'forelock', name: 'Forelock', description: 'Horse: a soft mane over the brow' },
    { id: 'spike', name: 'Spike', description: 'Penguin: a short feather spike' },
    { id: 'feather', name: 'Feather crest', description: 'Bird: a few raised feathers' },
  ],
  eyes: [
    { id: 'bead', name: 'Amber bead', description: 'The family eye: glassy, amber, dark pupil' },
    { id: 'bead-big', name: 'Big bead', description: 'A larger, rounder eye' },
    { id: 'bead-soft', name: 'Soft bead', description: 'A slightly smaller, gentler eye' },
  ],
  nose: [
    { id: 'snout', name: 'Snout nose', description: 'Bear: a small dark nose on a soft snout' },
    { id: 'muzzle', name: 'Muzzle', description: 'Calf / horse: a wide soft muzzle with nostrils' },
    { id: 'bill-duck', name: 'Duck bill', description: 'A flat orange bill' },
    { id: 'beak-penguin', name: 'Penguin beak', description: 'A short pointed beak' },
    { id: 'beak-bird', name: 'Bird beak', description: 'A small tapered beak' },
    { id: 'none', name: 'None' },
  ],
  mouth: [
    { id: 'smile', name: 'Smile', description: 'A soft upturned line on the muzzle' },
    { id: 'jaw', name: 'Beak jaw', description: 'Birds: the lower bill opens when it talks' },
    { id: 'none', name: 'None' },
  ],
  arms: [
    { id: 'paws', name: 'Plush paws', description: 'Short arms with contrast tips' },
    { id: 'forelegs', name: 'Forelegs', description: 'Chubby forelegs with fuzzy ankle cuffs' },
    { id: 'flippers', name: 'Flipper wings', description: 'Penguin: soft paddle wings' },
    { id: 'wings', name: 'Feather wings', description: 'Duck / bird: layered plush feathers' },
  ],
  feet: [
    { id: 'paws', name: 'Padded paws', description: 'Chunky flat-bottomed plush feet' },
    { id: 'hooves', name: 'Hooves', description: 'Stubby hooves with a fuzzy cuff' },
    { id: 'webbed', name: 'Webbed feet', description: 'Orange three-toed webbed feet' },
    { id: 'talons', name: 'Talons', description: 'Slim scaled feet with little claws' },
  ],
  tail: [
    { id: 'nub', name: 'Nub', description: 'A small round tail' },
    { id: 'plume', name: 'Plume', description: 'Horse / calf: a soft hanging plume' },
    { id: 'fan', name: 'Feather fan', description: 'Bird: a short fan of tail feathers' },
    { id: 'stub', name: 'Stub', description: 'Penguin / duck: a tiny stub' },
  ],
  belly: [
    { id: 'belly', name: 'Belly patch', description: 'A lighter oval on the belly' },
    { id: 'belly-face', name: 'Belly + face', description: 'A continuous lighter panel up the front' },
    { id: 'blaze', name: 'Belly + blaze', description: 'A belly patch and a white blaze up the face' },
    { id: 'none', name: 'None' },
  ],
};

/** Base proportions every species starts from (the blueprint's "Chubby Egg"). */
/**
 * THE BASE TORSO — one set of proportions for the whole family, measured off the
 * five renders (see `fluffies.measurements.md`). Every species composes it
 * unchanged: only the head, the head items, the limbs and the tail differ. The
 * "shared torso" test fails if a species (or a body part) moves any of these.
 */
export const FLUFFIES_BASE_TORSO = {
  chestR: 0.46,
  chestY: -0.12,
  bellyR: 0.62,
  bellyY: -0.46,
  bottomR: 0.5,
  bottomY: -0.7,
  torsoD: 0.94,
} as const;

export const CHUBBY_EGG: FluffiesBodyParams = {
  headR: 0.5,
  headW: 1.16,
  headH: 1.0,
  headD: 0.98,
  headY: 0.62,
  crown: 0,
  ...FLUFFIES_BASE_TORSO,
  legX: 0.2,
  legR: 0.15,
  legTop: -0.42,
  legBottom: -0.92,
  muzzleY: 0.38,
  muzzleR: 0,
  muzzleW: 1,
  muzzleOut: 0.06,
  cheekR: 0.15,
  cheekX: 0.28,
  cheekY: 0.52,
  browR: 0,
  browX: 0.22,
  browY: 0.66,
  browShelfR: 0,
  browFront: 0,
  browLip: 0,
  bridgeR: 0,
  chinR: 0,
  socketR: 0,
  blend: 0.18,
};

const P = (over: Partial<FluffiesBodyParams>): FluffiesBodyParams => ({ ...CHUBBY_EGG, ...over });

/**
 * The six species of the family. Bear, calf, penguin, duck and horse are the
 * five the blueprint names; the brown bird came with the renders. Every part is
 * swappable afterwards, so a species is a starting point, not a fixed character.
 */
export const FLUFFIES_SPECIES: Record<string, FluffiesSpecies> = {
  bear: {
    id: 'bear',
    name: 'Bear',
    tagline: 'Round ears, a soft snout, plush paws',
    palette: { fur: '#a4713f', belly: '#f0dcc0', accent: '#4a3423', accent2: '#d9b48f' },
    body: P({ muzzleR: 0.19, muzzleY: 0.38, muzzleW: 1.02, muzzleOut: 0.09, browR: 0.13, browX: 0.208, browY: 0.585, browShelfR: 0.17, browFront: 0.12, browLip: 0.515, bridgeR: 0.06, chinR: 0.1, socketR: 0, cheekR: 0.2, cheekX: 0.29 }),
    parts: { body: 'chubby-egg', head: 'round', ears: 'round', horns: 'none', crest: 'none', eyes: 'bead', nose: 'snout', mouth: 'smile', arms: 'paws', feet: 'paws', tail: 'nub', belly: 'belly' },
    markings: [{ at: [0, -0.34], radii: [0.34, 0.4], front: 0.1, soft: 0.75 }, { at: [0, 0.38], radii: [0.155, 0.19], front: 0.25, soft: 0.6 }],
    shortFur: [{ at: [0, 0.32, 0.44], radii: [0.28, 0.24, 0.32], length: 0.62, lighten: 0.1 }],
    anchor: { y: 0.46, width: 0.7, height: 0.62 },
    eye: { size: 0.34, spacing: 0.54, depth: 0.25, outlineWidth: 0.14 },
    mouth: { shape: 'smile', width: 0.16 },
  },
  calf: {
    id: 'calf',
    name: 'Highland calf',
    tagline: 'Shaggy ginger coat, cream horns, a wide muzzle',
    palette: { fur: '#b2602c', belly: '#f2d9bd', accent: '#7a5a48', accent2: '#e8d6b8' },
    body: P({ headY: 0.5, headW: 1.12, muzzleR: 0.2, muzzleY: 0.26, muzzleW: 1.25, cheekR: 0.17, cheekX: 0.29, crown: 0.1 }),
    parts: { body: 'chubby-egg', head: 'wide', ears: 'side', horns: 'calf', crest: 'tuft', eyes: 'bead', nose: 'muzzle', mouth: 'smile', arms: 'forelegs', feet: 'hooves', tail: 'plume', belly: 'belly' },
    markings: [{ at: [0, -0.36], radii: [0.34, 0.42], front: 0.1 }],
    shortFur: [{ at: [0, 0.26, 0.46], radii: [0.32, 0.2, 0.32], length: 0.55, lighten: 0.08 }],
    anchor: { y: 0.44, width: 0.7, height: 0.6 },
    eye: { size: 0.37, spacing: 0.5, depth: 0.8, outlineWidth: 0.14 },
    mouth: { shape: 'grin', width: 0.22 },
    furLength: 1.5,
    droop: 5,
  },
  penguin: {
    id: 'penguin',
    name: 'Penguin',
    tagline: 'Dark coat, cream face panel, orange beak and feet',
    palette: { fur: '#3c424c', belly: '#efe4d2', accent: '#f0a02a', accent2: '#d98b1f' },
    body: P({ headW: 1.04, headH: 1.0, legR: 0.13, legX: 0.19, muzzleR: 0.14, muzzleY: 0.3, muzzleOut: 0.03, cheekR: 0.12, crown: 0 }),
    parts: { body: 'chubby-egg', head: 'round', ears: 'none', horns: 'none', crest: 'spike', eyes: 'bead-big', nose: 'beak-penguin', mouth: 'jaw', arms: 'flippers', feet: 'webbed', tail: 'stub', belly: 'belly-face' },
    markings: [
      { at: [0, -0.34], radii: [0.34, 0.42], front: 0.05, soft: 0.2 },
      { at: [0, 0.48], radii: [0.4, 0.34], front: 0.05, soft: 0.3 },
    ],
    anchor: { y: 0.46, width: 0.7, height: 0.62 },
    eye: { size: 0.4, spacing: 0.48, depth: 0.85, outlineWidth: 0.12 },
    mouth: { shape: 'grin', width: 0.16 },
    furLength: 0.8,
    droop: 1.2,
  },
  duck: {
    id: 'duck',
    name: 'Duck',
    tagline: 'Butter-yellow down, a flat bill, webbed feet',
    palette: { fur: '#f2c66a', belly: '#fdf3dd', accent: '#f0a02a', accent2: '#e08f22' },
    body: P({ headW: 1.04, headR: 0.47, legR: 0.12, muzzleR: 0.13, muzzleY: 0.3, muzzleOut: 0.02, cheekR: 0.16, cheekX: 0.27 }),
    parts: { body: 'chubby-egg', head: 'round', ears: 'none', horns: 'none', crest: 'tuft', eyes: 'bead-big', nose: 'bill-duck', mouth: 'jaw', arms: 'wings', feet: 'webbed', tail: 'stub', belly: 'belly' },
    markings: [{ at: [0, -0.34], radii: [0.32, 0.4], front: 0.1 }],
    anchor: { y: 0.44, width: 0.7, height: 0.62 },
    eye: { size: 0.41, spacing: 0.48, depth: 0.85, outlineWidth: 0.12 },
    mouth: { shape: 'grin', width: 0.16 },
    furLength: 0.85,
    droop: 1.4,
  },
  horse: {
    id: 'horse',
    name: 'Horse',
    tagline: 'Chestnut coat, long ears, a forelock, hooves',
    palette: { fur: '#a4571f', belly: '#f0dcbd', accent: '#5d4a3a', accent2: '#d8b98a' },
    body: P({ headY: 0.54, headH: 1.06, headW: 1.0, muzzleR: 0.19, muzzleY: 0.24, muzzleW: 1.15, muzzleOut: 0.1, cheekR: 0.14, crown: 0.05 }),
    parts: { body: 'chubby-egg', head: 'tall', ears: 'long', horns: 'none', crest: 'forelock', eyes: 'bead', nose: 'muzzle', mouth: 'smile', arms: 'forelegs', feet: 'hooves', tail: 'plume', belly: 'blaze' },
    markings: [
      { at: [0, -0.36], radii: [0.34, 0.42], front: 0.1 },
      { at: [0, 0.52], radii: [0.08, 0.36], front: 0.1, soft: 0.35 },
    ],
    shortFur: [{ at: [0, 0.22, 0.48], radii: [0.3, 0.18, 0.3], length: 0.5, lighten: 0.06 }],
    anchor: { y: 0.46, width: 0.68, height: 0.6 },
    eye: { size: 0.37, spacing: 0.5, depth: 0.8, outlineWidth: 0.14 },
    mouth: { shape: 'grin', width: 0.2 },
    furLength: 0.95,
    droop: 2.4,
  },
  bird: {
    id: 'bird',
    name: 'Brown bird',
    tagline: 'A cream head, a brown body, wide feather wings',
    palette: { fur: '#8b5a2e', belly: '#f0e4cf', accent: '#f0b03a', accent2: '#6b4423' },
    body: P({ headR: 0.49, headW: 1.06, headH: 0.98, legR: 0.11, legX: 0.18, muzzleR: 0.12, muzzleY: 0.28, muzzleOut: 0.04, cheekR: 0.14 }),
    parts: { body: 'chubby-egg', head: 'round', ears: 'none', horns: 'none', crest: 'feather', eyes: 'bead-big', nose: 'beak-bird', mouth: 'jaw', arms: 'wings', feet: 'talons', tail: 'fan', belly: 'belly-face' },
    markings: [
      { at: [0, -0.32], radii: [0.3, 0.38], front: 0.05, soft: 0.22 },
      { at: [0, 0.5], radii: [0.44, 0.36], front: 0.05, soft: 0.35 },
    ],
    anchor: { y: 0.46, width: 0.7, height: 0.64 },
    eye: { size: 0.41, spacing: 0.48, depth: 0.85, outlineWidth: 0.12 },
    mouth: { shape: 'grin', width: 0.15 },
    furLength: 0.9,
    droop: 1.6,
  },
};

/** Species ids in blueprint order (bear, calf, penguin, duck, horse) then the bird. */
export const FLUFFIES_SPECIES_ORDER = ['bear', 'calf', 'penguin', 'duck', 'horse', 'bird'] as const;

/** The parts of a species, with any per-avatar overrides applied. */
export function resolveParts(species: FluffiesSpecies, overrides?: FluffiesParts): Required<FluffiesParts> {
  return { ...species.parts, ...(overrides ?? {}) } as Required<FluffiesParts>;
}

/** A species record by id (unknown ids fall back to the bear, never throw). */
export function getSpecies(id: string | undefined): FluffiesSpecies {
  return (id && FLUFFIES_SPECIES[id]) || FLUFFIES_SPECIES.bear!;
}

/** Silhouette tweaks of the `body` slot parts (merged over the species proportions). */
export const FLUFFIES_BODY_SHAPES: Record<string, Partial<FluffiesBodyParams>> = {
  // one silhouette for the family: the shared torso. A second entry here would be drift.
  'chubby-egg': {},
};

/** Silhouette tweaks of the `head` slot parts. */
export const FLUFFIES_HEAD_SHAPES: Record<string, Partial<FluffiesBodyParams>> = {
  round: {},
  wide: { headW: 1.14, headH: 0.97, cheekR: 0.17, cheekX: 0.3 },
  tall: { headW: 0.99, headH: 1.08, headY: 0.54 },
};

/** The effective proportions of a species with its body / head parts applied. */
export function silhouetteOf(species: FluffiesSpecies, bodyId?: string, headId?: string): FluffiesBodyParams {
  const body = (bodyId && FLUFFIES_BODY_SHAPES[bodyId]) || {};
  const head = (headId && FLUFFIES_HEAD_SHAPES[headId]) || {};
  return { ...species.body, ...(species.head ?? {}), ...body, ...head };
}

declare module '../../core/types/AvatarDefinition.ts' {
  interface AvatarDefinition {
    /** Fluffies part ids, one per slot (the species sets the defaults). */
    parts?: FluffiesParts;
    /** Species this avatar was composed from (drives the SDF field + part colours). */
    species?: string;
  }
}
