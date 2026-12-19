import { registerAvatarStudio } from '../../core/studio/manifest.ts';
import { FLUFFIES_FAMILIES } from './fluffies.family.ts';

/** Fluffies studio: the six species as presets, every slot as a composer atom, big stage. */
export function registerFluffiesStudio(): void {
  registerAvatarStudio({
    id: 'fluffies',
    label: 'Fluffies',
    title: 'Fluffies Avatar Studio',
    families: [...FLUFFIES_FAMILIES],
    renderer: 'three',
    stage: { size: 'large', zoom: 1.22 },
    previews: 'none',
    sections: [
      { id: 'characters', label: 'Characters / Parts', items: [{ type: 'presets' }, { type: 'divider' }, { type: 'composer' }, { type: 'attach' }] },
      { id: 'parameters', label: 'Parameters', items: [{ type: 'channels' }, { type: 'controls', groups: '*' }] },
      { id: 'behaviors', label: 'Behaviors', items: [{ type: 'behaviors', chain: true }] },
      { id: 'events', label: 'Events', items: [{ type: 'events' }] },
    ],
    source: { kind: 'catalog' },
    order: 2,
  });
}
