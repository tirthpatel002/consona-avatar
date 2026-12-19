/**
 * Data-only install entry of the Fluffies family (no `three`):
 * registering the family, atoms, presets, defaults, channels, behaviors and the
 * studio. The renderer package (`./three`) loads lazily on first render.
 */
import { installFluffiesFur } from './fluffies.fur.ts';
import { installFluffiesDefaults } from './fluffies.defaults.ts';
import { installFluffiesChannels } from './fluffies.channels.ts';
import { installFluffiesBehaviors } from './fluffies.behaviors.ts';
import { registerFluffiesCatalog } from './fluffies.catalog.ts';

installFluffiesFur();
installFluffiesDefaults();
installFluffiesChannels();
installFluffiesBehaviors();
registerFluffiesCatalog();

export * from './fluffies.catalog.ts';
