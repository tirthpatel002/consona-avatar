import { registerAvatarFamily, registerAvatarPreset } from '../../core/catalog/catalog.ts';
import { registerFluffiesAtoms } from './fluffies.atoms.ts';
import { registerFluffiesStudio } from './fluffies.studio.ts';
import { fluffiesCompositions } from './fluffies.presets.ts';
import { FLUFFIES_FAMILY } from './fluffies.family.ts';

export { FLUFFIES_FAMILY };

/** The family's Three.js package (loaded lazily on first render). */
const installFluffiesThree = () => import('./three/index.ts');

let done = false;
/** Publish the Fluffies atoms, family, presets and studio (idempotent). */
export function registerFluffiesCatalog(): void {
  if (done) return;
  done = true;
  registerFluffiesAtoms();
  registerFluffiesStudio();
  registerAvatarFamily({
    id: FLUFFIES_FAMILY,
    name: 'Fluffies',
    renderer: 'three',
    plugins: [],
    install: installFluffiesThree,
    description: 'Plush baby animals on the "Chubby Egg" blueprint: swappable body, head, ears, muzzle, arms, feet and tail',
  });
  for (const composition of fluffiesCompositions) {
    registerAvatarPreset({
      family: FLUFFIES_FAMILY,
      composition,
      tags: ['plush', 'fluffies', (composition.id ?? '').includes('wings') || (composition.id ?? '').includes('long-ears') ? 'crossbreed' : 'species'],
    });
  }
}
