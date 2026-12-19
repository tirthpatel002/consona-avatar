/**
 * Fluffies atoms — the composition surface of the family.
 *
 * `species` builds a whole Fluffy; every other atom swaps ONE slot (body
 * proportions, head shape, ears, horns, crest, eyes, nose, mouth, arms, feet,
 * tail, belly marking). A preset is a species composition; a crossbreed is a
 * species plus one swapped slot.
 */
import type { AvatarBodyOptions, AvatarDefinition } from '../../core/types/AvatarDefinition.ts';
import type { AvatarDraft } from '../../core/catalog/catalog.ts';
import { registerAvatarAtom, registerAvatarAtomVariant } from '../../core/catalog/catalog.ts';
import type { AvatarFurOptions } from '../../core/plugins/fur.schema.ts';
import type { ShellFurParams } from '../../core/plugins/plush.schema.ts';
import { FLUFFIES_FAMILY } from './fluffies.family.ts';
import {
  FLUFFIES_PART_CATALOG,
  FLUFFIES_SPECIES,
  FLUFFIES_SPECIES_ORDER,
  getSpecies,
  silhouetteOf,
} from './fluffies.parts.ts';
import type { FluffiesParts, FluffiesSlot, FluffiesSpecies } from './fluffies.parts.ts';

/** The atom ids the family composes with (in picker order). */
export const FLUFFIES_ATOMS = ['species', 'body', 'head', 'ears', 'horns', 'crest', 'eyes', 'nose', 'mouth', 'arms', 'feet', 'tail', 'belly'] as const;

const SLOT_LABELS: Record<FluffiesSlot, string> = {
  body: 'Body',
  head: 'Head',
  ears: 'Ears',
  horns: 'Horns',
  crest: 'Crest',
  eyes: 'Eyes',
  nose: 'Muzzle / beak',
  mouth: 'Mouth',
  arms: 'Arms',
  feet: 'Feet',
  tail: 'Tail',
  belly: 'Marking',
};

/**
 * Field space (feet at y = -1) and body space (feet at y = 0) differ by
 * `BODY_CENTER_Y`, which is also the rig's `bodyCenterY`. Because the two are
 * equal, an eye anchor's `y` is simply its field-space height, and a mouth
 * offset is measured down from it.
 */
export const FLUFFIES_BODY_CENTER_Y = 1.0;

/** Build the definition of a species (used by the `species` atom and by the presets). */
export function speciesDefinition(species: FluffiesSpecies): Partial<AvatarDefinition> {
  const sil = silhouetteOf(species, species.parts.body, species.parts.head);
  const eyeY = sil.headY - 0.06;
  const beak = species.parts.mouth === 'jaw';
  const fur: AvatarFurOptions = {
    length: 0.052 * (species.furLength ?? 1),
    droop: species.droop ?? 2.2,
    regions: (species.shortFur ?? []).map((r) => ({ center: r.at, radii: r.radii, length: r.length ?? 0.6, lighten: r.lighten ?? 0.08, soft: 0.35 })),
  };
  const plush: Partial<ShellFurParams> = { tint: species.palette.belly };
  const body: AvatarBodyOptions = {
    shape: 'fluffies:egg',
    params: { species: species.id, body: species.parts.body, head: species.parts.head },
    color: species.palette.fur,
  };
  return {
    family: FLUFFIES_FAMILY,
    species: species.id,
    body,
    position: [0, 0, 0],
    anchor: { y: eyeY, width: species.anchor.width, height: species.anchor.height },
    eyes: {
      size: species.eye?.size ?? 0.46,
      spacing: species.eye?.spacing ?? 0.46,
      depth: species.eye?.depth ?? 0.85,
      outlineWidth: species.eye?.outlineWidth ?? 0.16,
    },
    mouth: beak
      ? false
      : {
          shape: species.mouth?.shape ?? 'smile',
          width: species.mouth?.width ?? 0.2,
          height: (sil.muzzleY - 0.02) - eyeY,
          open: species.mouth?.open ?? 0.25,
        },
    parts: { ...species.parts },
    fur,
    plush,
  };
}

/** Merge a slot pick into a draft (the body / head picks also reach the SDF params). */
function setSlot(d: AvatarDraft, slot: FluffiesSlot, id: string): void {
  const parts: FluffiesParts = { ...(d.def.parts ?? {}) };
  parts[slot] = id;
  d.def.parts = parts;
  if (slot === 'body' || slot === 'head') {
    const body = (d.def.body ?? { shape: 'fluffies:egg', color: '#a4713f' }) as AvatarBodyOptions;
    d.def.body = { ...body, params: { ...(body.params ?? {}), [slot]: id } };
  }
  if (slot === 'nose' || slot === 'mouth') {
    // a beak IS the mouth: no decal, the lower bill is the jaw. A muzzle gets the decal back.
    const species = getSpecies(d.def.species);
    const nose = parts.nose ?? species.parts.nose;
    const beak = nose.startsWith('beak') || nose === 'bill-duck';
    if (slot === 'nose') parts.mouth = beak ? 'jaw' : parts.mouth === 'jaw' ? 'smile' : (parts.mouth ?? species.parts.mouth);
    const jaw = (parts.mouth ?? species.parts.mouth) === 'jaw';
    d.def.mouth = jaw ? false : { shape: 'smile', width: species.mouth?.width ?? 0.2, ...(typeof d.def.mouth === 'object' ? d.def.mouth : {}) };
  }
}

let done = false;
/** Register the family's atoms + variants (idempotent). */
export function registerFluffiesAtoms(): void {
  if (done) return;
  done = true;

  registerAvatarAtom({ id: 'species', name: 'Species', order: 0, family: FLUFFIES_FAMILY, description: 'A whole Fluffy: proportions, palette and every part' });
  for (const id of FLUFFIES_SPECIES_ORDER) {
    const s = FLUFFIES_SPECIES[id]!;
    registerAvatarAtomVariant({
      atom: 'species',
      id,
      name: s.name,
      family: FLUFFIES_FAMILY,
      swatch: s.palette.fur,
      description: s.tagline,
      apply(d) {
        Object.assign(d.def, speciesDefinition(s));
        d.meta.species = s.id;
      },
    });
  }

  const slots: FluffiesSlot[] = ['body', 'head', 'ears', 'horns', 'crest', 'eyes', 'nose', 'mouth', 'arms', 'feet', 'tail', 'belly'];
  slots.forEach((slot, i) => {
    registerAvatarAtom({ id: slot, name: SLOT_LABELS[slot], order: i + 1, family: FLUFFIES_FAMILY, description: `Swap the ${SLOT_LABELS[slot].toLowerCase()} part` });
    for (const option of FLUFFIES_PART_CATALOG[slot]) {
      registerAvatarAtomVariant({
        atom: slot,
        id: option.id,
        name: option.name,
        family: FLUFFIES_FAMILY,
        description: option.description,
        apply(d) {
          setSlot(d, slot, option.id);
        },
      });
    }
  });
}
