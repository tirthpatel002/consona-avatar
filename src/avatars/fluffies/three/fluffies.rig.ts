/**
 * The Fluffies rig: which parts build the character, where the joints are, how
 * the upper limbs are simulated, and the anchors that let an atom sit in a paw,
 * on the head or at the mouth.
 */
import * as THREE from 'three';
import { registerAnchors } from '../../../adapters/three/rig/anchors.ts';
import type { RigAnchorFrame, RigAnchorSource } from '../../../adapters/three/rig/anchors.ts';
import { registerRigProfile } from '../../../adapters/three/rig/atomDrawers.ts';
import type { AvatarAnchorName } from '../../../core/atom/atom.ts';
import { configureTentacles } from '../../../adapters/three/rig/parts/tentacles.ts';
import type { TentacleLayout } from '../../../adapters/three/rig/parts/tentacles.ts';
import { FLUFFIES_BODY_CENTER_Y } from '../fluffies.atoms.ts';
import { FLUFFIES_FAMILY } from '../fluffies.family.ts';
import { getSpecies, resolveParts, silhouetteOf } from '../fluffies.parts.ts';

/** Upper-limb feel per `arms` part: where the arms leave the body and how far they reach. */
const ARM_LAYOUTS: Record<string, { length: number; rootRadius: number; tipRadius: number; dir: [number, number, number]; y: number; spread: number }> = {
  paws: { length: 0.26, rootRadius: 0.165, tipRadius: 0.155, dir: [1, -0.45, 0.14], y: 0.98, spread: 0.4 },
  forelegs: { length: 0.46, rootRadius: 0.125, tipRadius: 0.105, dir: [1, -0.42, 0.12], y: 0.95, spread: 0.42 },
  flippers: { length: 0.4, rootRadius: 0.135, tipRadius: 0.06, dir: [1, -0.1, 0.06], y: 1.02, spread: 0.38 },
  wings: { length: 0.5, rootRadius: 0.1, tipRadius: 0.045, dir: [1, 0.22, 0.02], y: 1.0, spread: 0.36 },
};

/** The family's rig profile: the body, its plush skin, the eyes, the parts, the mouth, then dynamics. */
export function registerFluffiesRig(): void {
  registerRigProfile(FLUFFIES_FAMILY, {
    atoms: ['sdfBody', 'shellFur', 'reliefEyes', 'fluffies:parts', 'tentacles', 'reliefMouth', 'accessories', 'atoms', 'effects', 'jelly'],
    bodyCenterY: FLUFFIES_BODY_CENTER_Y,
    pivots: [],
  });

  // ---- upper limbs: two simulated chains (arms / wings), furred in the family style
  configureTentacles(FLUFFIES_FAMILY, (def): TentacleLayout => {
    const species = getSpecies(def.species);
    const parts = resolveParts(species, def.parts);
    const sil = silhouetteOf(species, parts.body, parts.head);
    const arm = ARM_LAYOUTS[parts.arms] ?? ARM_LAYOUTS.paws!;
    // roots start just outside the skin, so the collision response never pushes a chain up the body
    const spread = Math.max(arm.spread, sil.chestR + 0.04);
    const y = sil.chestY;
    return {
      roots: [
        { position: [spread, y, 0.03], direction: [1, arm.dir[1], arm.dir[2]] },
        { position: [-spread, y, 0.03], direction: [-1, arm.dir[1], arm.dir[2]] },
      ],
      length: arm.length,
      rootRadius: arm.rootRadius,
      tipRadius: arm.tipRadius,
      floorY: 0.08,
      segments: 10,
      rootLength: 0.07,
      rootBlend: 0.06,
      rootInset: 0.18,
      stiffness: [0.4, 0.02],
      damping: 0.97,
      gravity: 5.5,
      reach: { limb: 0, sides: { right: 0, left: 1 }, offset: [0, -0.08, 0.08], strength: 0.4 },
      collision: { margin: 0.06 },
    };
  });

  // ---- anchors: paws are the hands, plus two wing tips for spreading the wings wide
  registerAnchors(FLUFFIES_FAMILY, (name: AvatarAnchorName, src: RigAnchorSource, out: RigAnchorFrame): boolean => {
    if (name === 'hand' || name === 'hand.left' || name === 'hand.right') {
      const i = name === 'hand.left' ? 1 : 0;
      if (src.limbs && src.limbs.count > i) return src.limbs.tip(i, out);
      if (src.limbs && src.limbs.count > 0) return src.limbs.tip(0, out);
      return false;
    }
    if (name === 'wing.left' || name === 'wing.right') {
      const side = name === 'wing.right' ? 1 : -1;
      out.position.set(side * 1.05, FLUFFIES_BODY_CENTER_Y + 1.02, 0.04);
      out.normal.set(side, 0.28, 0).normalize();
      return true;
    }
    return false;
  });
  void THREE;
}
