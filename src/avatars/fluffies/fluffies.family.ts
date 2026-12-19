/** The Fluffies mascot family — plush baby animals on the "Chubby Egg" blueprint. */
export const FLUFFIES_FAMILY = 'fluffies';

/** Every family id this package publishes (one family, six species as presets). */
export const FLUFFIES_FAMILIES = [FLUFFIES_FAMILY] as const;

export type FluffiesFamily = (typeof FLUFFIES_FAMILY)[number];
