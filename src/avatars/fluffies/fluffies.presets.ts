/**
 * Fluffies presets: the six species, plus two crossbreeds that exist only to
 * prove the part system — a bear with bird wings and a fan tail, a duck with
 * long horse ears. Any other combination composes the same way.
 */
import { composeAvatar } from '../../core/catalog/catalog.ts';
import type { AvatarComposition } from '../../core/catalog/catalog.ts';
import type { ResolvedAvatarDefinition } from '../../core/define/resolveAvatar.ts';
import { registerFluffiesAtoms } from './fluffies.atoms.ts';
import { FLUFFIES_FAMILY } from './fluffies.family.ts';
import { FLUFFIES_SPECIES_ORDER } from './fluffies.parts.ts';

const SPECIES_NAMES: Record<string, string> = {
  bear: 'Bear',
  calf: 'Highland calf',
  penguin: 'Penguin',
  duck: 'Duck',
  horse: 'Horse',
  bird: 'Brown bird',
};

export const fluffiesCompositions: AvatarComposition[] = [
  ...FLUFFIES_SPECIES_ORDER.map((id) => ({
    id: `fluffies-${id}`,
    name: SPECIES_NAMES[id] ?? id,
    family: FLUFFIES_FAMILY,
    atoms: { species: id },
  })),
  {
    id: 'fluffies-bear-wings',
    name: 'Bear · bird wings',
    family: FLUFFIES_FAMILY,
    atoms: { species: 'bear', arms: 'wings', tail: 'fan', crest: 'feather' },
  },
  {
    id: 'fluffies-duck-long-ears',
    name: 'Duck · long ears',
    family: FLUFFIES_FAMILY,
    atoms: { species: 'duck', ears: 'long', feet: 'paws', tail: 'plume' },
  },
];

registerFluffiesAtoms();

/** The composed presets (one resolved definition each). */
export const fluffiesPresets: ResolvedAvatarDefinition[] = fluffiesCompositions.map((c) => composeAvatar(c));
