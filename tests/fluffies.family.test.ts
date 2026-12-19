/**
 * Fluffies family — the part system, the speech driver and the blueprint rules.
 * These run without a renderer: they read the registry, the composed presets and
 * the SDF field, so a part swap or a mouth that stops opening fails here.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../src/avatars/fluffies/install.ts';
import { getAvatarPreset, listAvatarPresets, listAvatarAtoms, listAvatarAtomVariants, composeAvatar, getAvatarFamily } from '../src/core/catalog/catalog.ts';
import { FLUFFIES_FAMILY } from '../src/avatars/fluffies/fluffies.family.ts';
import { FLUFFIES_BASE_TORSO, FLUFFIES_BODY_SHAPES, FLUFFIES_SPECIES, FLUFFIES_SPECIES_ORDER, silhouetteOf, getSpecies } from '../src/avatars/fluffies/fluffies.parts.ts';
import { createFluffiesField, fieldSurfaceAt } from '../src/avatars/fluffies/fluffies.sdf.ts';
import { listChannels } from '../src/core/channel/channel.ts';
import { listBehaviors } from '../src/core/animation/behaviors.ts';

test('the family publishes six species and no octopus', () => {
  const family = getAvatarFamily(FLUFFIES_FAMILY);
  assert.ok(family, 'family registered');
  assert.equal(family!.renderer, 'three');
  assert.deepEqual([...FLUFFIES_SPECIES_ORDER].sort(), ['bear', 'bird', 'calf', 'duck', 'horse', 'penguin']);
  const names = Object.values(FLUFFIES_SPECIES).map((s) => `${s.id} ${s.name}`.toLowerCase());
  assert.ok(!names.some((n) => n.includes('octopus')), 'no octopus in the family');
});

test('every species composes into a preset with its own parts and palette', () => {
  for (const id of FLUFFIES_SPECIES_ORDER) {
    const preset = getAvatarPreset(`fluffies-${id}`);
    assert.ok(preset, `preset fluffies-${id} exists`);
    const def = preset!.definition;
    assert.equal(def.family, FLUFFIES_FAMILY);
    assert.equal(def.species, id);
    assert.equal(def.body.shape, 'fluffies:egg');
    assert.deepEqual(def.position, [0, 0, 0], 'feet on the ground plane');
    assert.ok(def.body.color, 'body colour from the palette');
    assert.equal(def.parts?.body, FLUFFIES_SPECIES[id]!.parts.body);
    // the eye anchor sits on the head, and the mouth hangs below it
    const sil = silhouetteOf(FLUFFIES_SPECIES[id]!, FLUFFIES_SPECIES[id]!.parts.body, FLUFFIES_SPECIES[id]!.parts.head);
    assert.ok(Math.abs(def.anchor.y - (sil.headY - 0.06)) < 1e-6);
    if (def.mouth) assert.ok(def.mouth.height < 0, 'mouth below the eye anchor');
    else assert.equal(def.parts?.mouth, 'jaw', 'no mouth decal only for beaks');
  }
});

test('every slot is an atom with swappable variants', () => {
  const atoms = listAvatarAtoms(FLUFFIES_FAMILY).map((a) => a.id);
  for (const slot of ['species', 'body', 'head', 'ears', 'horns', 'crest', 'eyes', 'nose', 'mouth', 'arms', 'feet', 'tail', 'belly']) {
    assert.ok(atoms.includes(slot), `${slot} atom registered`);
    const variants = listAvatarAtomVariants(slot, FLUFFIES_FAMILY).length;
    if (slot === 'body') assert.equal(variants, 1, 'the body slot is the ONE shared silhouette, by design');
    else assert.ok(variants > 1, `${slot} has variants`);
  }
  // swapping a slot keeps the species and changes only that part
  const swapped = composeAvatar({ family: FLUFFIES_FAMILY, atoms: { species: 'bear', ears: 'long', feet: 'hooves', tail: 'plume' } });
  assert.equal(swapped.species, 'bear');
  assert.equal(swapped.parts?.ears, 'long');
  assert.equal(swapped.parts?.feet, 'hooves');
  assert.equal(swapped.parts?.tail, 'plume');
  assert.equal(swapped.parts?.nose, 'snout', 'untouched slots keep the species part');
});

test('a beak swaps the mouth decal for a jaw', () => {
  const duck = composeAvatar({ family: FLUFFIES_FAMILY, atoms: { species: 'duck' } });
  assert.equal(duck.parts?.mouth, 'jaw');
  assert.ok(!duck.mouth, 'no decal on a bill');
  const beakToMuzzle = composeAvatar({ family: FLUFFIES_FAMILY, atoms: { species: 'duck', nose: 'muzzle' } });
  assert.equal(beakToMuzzle.parts?.mouth, 'smile');
  assert.ok(beakToMuzzle.mouth, 'the muzzle gets its decal back');
});

test('the speech channel and the part behaviors are on the family', () => {
  const channels = listChannels(FLUFFIES_FAMILY).map((c) => c.id);
  for (const id of ['speech', 'ears', 'tail']) assert.ok(channels.includes(id), `${id} channel`);
  const behaviors = listBehaviors(FLUFFIES_FAMILY).map((b) => b.name);
  for (const name of ['talk', 'listen', 'ear-flick', 'tail-wag', 'hop']) assert.ok(behaviors.includes(name), `${name} behavior`);
});

test('the SDF field is a closed, standing silhouette with a flat sole', () => {
  const species = getSpecies('bear');
  const sil = silhouetteOf(species, 'chubby-egg', 'round');
  const field = createFluffiesField({ ...sil, markings: species.markings });
  // inside the belly and the head, outside the body
  assert.ok(field.sdf(0, -0.34, 0) < 0, 'belly is solid');
  assert.ok(field.sdf(0, sil.headY, 0) < 0, 'head is solid');
  assert.ok(field.sdf(1.6, 0.5, 0) > 0, 'nothing floats beside the head');
  // it stands: the sole is flat at the floor
  assert.ok(Math.abs(field.sdf(0, -1.02, 0)) < 0.05, 'sole at the floor');
  assert.ok(field.sdf(0, -1.2, 0) > 0, 'nothing below the floor');
  // head and body are close to 1:1 in volume terms (blueprint rule)
  const headTop = sil.headY + sil.headR * sil.headH;
  const headBottom = sil.headY - sil.headR * sil.headH;
  const bodyHeight = headBottom - -1;
  assert.ok(Math.abs(headTop - headBottom - bodyHeight) < 0.45, 'head height ≈ body height');
  // the markings tint only the front of the belly
  const tint = field.attributes!.furTint!;
  assert.ok(tint([0, -0.34, 0.45], [0, 0, 1]) > 0.6, 'belly front is lighter');
  assert.ok(tint([0, -0.34, -0.45], [0, 0, -1]) < 0.1, 'the back is not');
});

test('presets are listed for every species', () => {
  const ids = listAvatarPresets(FLUFFIES_FAMILY).map((p) => p.id);
  for (const id of FLUFFIES_SPECIES_ORDER) assert.ok(ids.includes(`fluffies-${id}`), `preset fluffies-${id}`);
  assert.ok(ids.length >= 8, 'species + the two crossbreeds');
});

test('every species composes the ONE shared torso', () => {
  for (const id of FLUFFIES_SPECIES_ORDER) {
    const s = FLUFFIES_SPECIES[id]!;
    for (const bodyId of Object.keys(FLUFFIES_BODY_SHAPES)) {
      const sil = silhouetteOf(s, bodyId, s.parts.head);
      for (const [k, v] of Object.entries(FLUFFIES_BASE_TORSO)) {
        assert.equal((sil as unknown as Record<string, number>)[k], v, `${id} / ${bodyId} changed the torso: ${k}`);
      }
    }
  }
});

test('the torso surface is identical across species', () => {
  const front = (id: string): number[] => {
    const s = FLUFFIES_SPECIES[id]!;
    const field = createFluffiesField({ ...silhouetteOf(s, s.parts.body, s.parts.head), markings: [] });
    // below the neck blend: the head legitimately softens the torso right under itself
    return [-0.42, -0.34, -0.26].map((y) => {
      const hit = fieldSurfaceAt(field, 0, y);
      assert.ok(hit, `${id} has a torso surface at ${y}`);
      return Math.round(hit!.z * 1e6) / 1e6;
    });
  };
  const reference = front('bear');
  for (const id of FLUFFIES_SPECIES_ORDER) assert.deepEqual(front(id), reference, `${id} draws a different torso`);
});
