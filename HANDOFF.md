# Fluffies handoff — branch `feat/fluffies-family`

State at handoff: the family is built and every species composes, but the bear has
**not** reached the reference yet. Do not present it as matched. The last frame is
`/downloads/proof/bear-anat6.png` (and `fluffies-bear-vs-calf-faces.png` for the
side-by-side against the calf reference).

## What is built

`src/avatars/fluffies/` — one SDF skin plus a part drawer, so a species is numbers:

| file | what it holds |
|---|---|
| `fluffies.parts.ts` | `FluffiesBodyParams`, the six species records, part catalogs, `FLUFFIES_BASE_TORSO`, `silhouetteOf` |
| `fluffies.sdf.ts` | the single body field: head, torso, leg stubs, muzzle, brow shelf, chin, cheeks, snout bridge, neck crease, flat sole; `furTint` / `furAO` attributes |
| `fluffies.fur.ts` | the plush pile (length, clumps, lean, density) |
| `fluffies.defaults.ts` | eyes (bead, iris gradient with a dark top edge, pupil), jelly, mouth |
| `fluffies.channels.ts` | `speech`, `ears`, `tail` channels |
| `fluffies.behaviors.ts` | talk, listen, ear-flick, tail-wag, hop — each writes a joint *request* |
| `fluffies.atoms.ts` | `speciesDefinition` and one atom per slot |
| `fluffies.presets.ts` | six species + two crossbreeds |
| `fluffies.studio.ts`, `fluffies.catalog.ts`, `install.ts`, `index.ts` | studio wiring, catalog, one-call install |
| `three/fluffies.bodies.ts` | registers the SDF as a body builder |
| `three/fluffies.parts.ts` | the part drawer: ears, horns, crest, muzzle/beak (+ jaw), arms, tufts, blush, feet, tail, speech driver |
| `three/fluffies.rig.ts` | rig profile and anchors (`hand*`, `wing.*`) |
| `fluffies.measurements.md` | the numbers, with the method for each |
| `measurements/measure.py`, `measure_face.py` | the measuring scripts (see the warning below) |

Swappable by design: body, head, ears, horns, crest, eyes, nose/muzzle, mouth,
arms, feet, tail and belly are each a slot, so any species can be recombined and
any part driven at runtime. The mouth is driven by the `speech` channel
(`fluffies.channels.ts` → the drawer's jaw/reliefMouth driver), which is the
"make it talk" requirement.

Library changes, each opt-in and on its own commit: `pupilSize`, `pupilColor`,
`irisGradient` (with `top` / `topFrom` for the shadowed upper edge) and painted
catchlight discs in `reliefEyes.ts`.

Tests: `tests/fluffies.family.test.ts` — 9 tests, including "every species
composes the ONE shared torso", "the torso surface is identical across species"
(sampled at y = −0.42 / −0.34 / −0.26 below the neck blend) and the closed-field
test. Whole suite: 180 passing. `npx tsc -p tsconfig.json --noEmit` clean.

Render harness: `tools/fluffies-render/` (esbuild bundle + headless Chrome).

## What is not built

- The bear does not match the calf reference. The gap is described below.
- The calf, penguin, duck, horse and bird compose and render but are **untuned** —
  the bear was to tune first, the bird last.
- No octopus (excluded by the user).
- The mouth has no talk animation verified against the reference motion; the
  channel and driver exist but were not exercised visually.

## Measured numbers, and the one method that is wrong

Live in `fluffies.measurements.md`. Two different methods were used, and they are
not equally trustworthy:

**Reliable — silhouette bounds** (figure extent per row from the white
background; no colour classification): body width 0.66·H, head width 0.57·H,
head:body 0.86, eye band 0.28–0.41·H from the top. These drove the corrections
that made the body wider and the head narrower than the belly.

**Invalid — the colour-mask face measure.** It reported eye/head 0.49–0.53 on
both frames, which would mean our eyes were the right size. Drawing the measured
boxes on both faces (`/downloads/proof/measure-overlay.png`) shows the boxes
covering the horns and half the head: the "iris" mask was catching warm ginger
fur, so it measured fur, not eyes. Every number from that script — eye size,
muzzle size, eye spacing — is void, and `measure_face.py` is marked draft for
this reason. Any future eye measurement must segment on the pupil (near-black,
low saturation, enclosed by a saturated iris inside a dark rim), not on hue.

## What failed, and why

- **Eye sockets as a sphere subtraction** cut through the eye dome and let body
  colour show through. The closed-field test catches it; the dish must always be
  shallower than the eye relief.
- **Tapered-tube arms** rendered as flat dark wedges for this family. Arms are
  built from two capsule segments with an elbow pivot instead.
- **Cheek tufts** rendered as pale beads stuck on the silhouette. Removed; the
  cheek bulge was widened instead. Crown and belly-edge tufts are kept.
- **Pupil at 0.95 of the iris** made the eye a gold ring around a black hole;
  it is 0.62 now.
- **The face measurement method** (above).

## Next steps, in order

1. Fix the eye measurement on the pupil, then re-measure the eye against the
   calf. Nothing else about the eyes should be tuned until that number is real.
2. Eye integration. The bead still reads as set on the head, not in it: the fur
   must close over the top *and* the sides, and the soft dark ring that currently
   surrounds each socket must go. That is a geometry problem (a lid/socket that
   follows the eye) more than a paint problem.
3. Pile with flow. The fur is longer and leans now, but it is still an even coat.
   His is locks: clumps with real shadow between them, sweeping across the face.
   Clump scale and strand density are the levers (`fluffies.fur.ts`).
4. The mouth. It is a thin line with nothing inside it now, but it is short and
   low; his is a wide, shallow upturn that sits on the muzzle pad.
5. Head against body on the full figure, then the arms: they hang from the
   shoulder now, but the paws are oversized cream blobs.
6. Then, and only then, the other five species: calf first (it is the reference
   target), bird last.
