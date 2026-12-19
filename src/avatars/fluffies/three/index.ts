/**
 * Three.js entry of the Fluffies family (loaded lazily on first render):
 * registers the SDF bodies, the part drawer, the rig profile, the limb layout
 * and the anchors, then publishes the family + presets.
 */
import { registerFluffiesBodies } from './fluffies.bodies.ts';
import { registerFluffiesParts } from './fluffies.parts.ts';
import { registerFluffiesRig } from './fluffies.rig.ts';
import { registerFluffiesCatalog } from '../fluffies.catalog.ts';

registerFluffiesBodies();
registerFluffiesParts();
registerFluffiesRig();
registerFluffiesCatalog();

export * from './fluffies.bodies.ts';
export * from './fluffies.parts.ts';
export * from './fluffies.rig.ts';
export * from '../index.ts';
