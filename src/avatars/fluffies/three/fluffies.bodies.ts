/**
 * The Fluffies body fields: one SDF per species, polygonised by the adapter's
 * `sdfBody` part. Proportions come from the species record plus the selected
 * `body` / `head` parts, so a silhouette swap never needs new geometry code.
 */
import { registerSdfBody } from '../../../adapters/three/rig/parts/sdfBody.ts';
import type { SdfBodyField } from '../../../adapters/three/rig/parts/sdfBody.ts';
import { getSpecies, silhouetteOf } from '../fluffies.parts.ts';
import { createFluffiesField } from '../fluffies.sdf.ts';

/** `body.shape` of every Fluffy. Params: `{ species, body?, head? }`. */
export const FLUFFIES_BODY_SHAPE = 'fluffies:egg';

let done = false;
/** Register the family's SDF bodies (idempotent). */
export function registerFluffiesBodies(): void {
  if (done) return;
  done = true;
  registerSdfBody(FLUFFIES_BODY_SHAPE, (params): SdfBodyField => {
    const species = getSpecies(params.species as string | undefined);
    const silhouette = silhouetteOf(species, params.body as string | undefined, params.head as string | undefined);
    return createFluffiesField({ ...silhouette, markings: species.markings, resolution: params.resolution as number | undefined });
  });
}
