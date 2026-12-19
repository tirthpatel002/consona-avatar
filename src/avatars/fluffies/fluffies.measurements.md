# Fluffies measurements — the renders are the spec

Every silhouette number in `fluffies.parts.ts` is meant to come from a
measurement of the reference render, not from taste. `measurements/measure.py`
reads the five 1024×1024 renders and prints the ratios below; run it with
`python3 src/avatars/fluffies/measurements/measure.py`.

Figure = coloured pixels (a neutral grey shadow and the white floor are excluded).
`H` = figure height in px, `W` = figure width. Ratios are against `H`, so they
transfer to the 2.0-unit body directly.

| species | H px | W/H | head width / H | body width / H | head width / body width | eye band y / H |
|---|---|---|---|---|---|---|
| penguin | 770 | 0.67 | 0.57 | 0.67 | 0.85 | 0.39 |
| bird    | 793 | 0.92 | 0.57 | 0.92 (wings) | 0.62 | 0.41 |
| horse   | 800 | 0.69 | 0.55 | 0.65 | 0.86 | 0.28 |
| duck    | 778 | 0.68 | 0.59 | 0.68 | 0.87 | 0.34 |
| calf    | 798 | 0.80 | 0.79 (with horns/ears) | 0.66 | 1.20 (horns) | 0.28 |

Reliable from this pass: total height, body width, head width, and the vertical
band the eyes sit in. **Not yet reliable**: the eye box and eye separation (the
warm-pixel mask merges both eyes and the muzzle into one blob), the muzzle box,
ear size and placement, and the foot height. Those need a segmentation pass that
splits the face into iris / pupil / muzzle by hue and value instead of one
"warm" mask. Until they are measured, the eye numbers stay at the family default
and are marked as unmeasured in `fluffies.parts.ts`.

## Values these ratios produce (2.0-unit body)

- body width = 0.66 × H → **1.32 units** → `bellyR 0.62`, `chestR 0.46`, `bottomR 0.50`
- head width = 0.57 × H → **1.14 units** → `headR 0.50`, `headW 1.14`
- head : body width = **0.86** — the head is a little narrower than the belly, never wider
- eyes sit at **0.28–0.41 × H** from the top, i.e. just above the head's vertical centre

## Open measurement work

1. Split the face: iris (warm, saturated), pupil (dark, neutral), muzzle (light, low chroma) as separate masks; then eye width / H, eye separation / head width, muzzle width and height.
2. Ears: bounding box of the head silhouette above the eye band, per species.
3. Limbs: arm length and thickness (bird, duck, penguin wings are measurable as the width beyond the body), foot height (bottom band of the figure).
4. Fur colour per region: dominant colour of the head band, the belly patch and the accent parts (beak, hooves), sampled away from the shading gradient.

## Eye numbers, measured on the frame and on his calf

Same script (`measurements/` face pass), amber ring as the iris, near-black as the pupil:

| frame | iris px (w×h) | pupil px | pupil / iris |
|---|---|---|---|
| ours (bear, 1024) | 187 × 320 | 124 / 167 | 0.66 / 0.89 |
| his calf (1024) | 309 × 384 | 248 / 259 | 0.80 / 0.84 |

So the pupil size is inside his range; the difference the eye still carries is the
iris itself — his is a deeper, darker amber with a gradient toward the rim, ours is
a flat bright amber. Colour, not size, is the remaining gap. The masks are noisy
(the amber test also catches the catchlight and the blush), so treat these as ±10%.

## Eye size against the head, measured on both frames

Face width taken at the row through the eye centres (not the widest head row — on
the calf that includes the horns, which deflates the ratio):

| frame | face width at eye row | eye width | eye / face |
|---|---|---|---|
| ours (bear) | 351 px | 186 / 187 px | 0.53 / 0.53 |
| his calf | 619 px | 307 / 307 px | 0.50 / 0.50 |

So the eyes are within ~6% of his, not "half the head against a third" — the
impression of oversized eyes comes from the iris being flat and bright and from
there being no socket or lid, not from the diameter. Ours is set 5% smaller
(0.19 → 0.18 of the anchor height) to land on his number. Muzzle: ours 361 px wide
(0.96 of the face at the eye row), his 637 px (1.01) — the muzzle width is right;
what differs is its shape and the nose on it, not its size.
