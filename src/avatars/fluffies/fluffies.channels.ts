/**
 * Fluffies channels — the continuous drivers that move parts.
 *
 * `speech` is the talking driver: feed it the live amplitude of the audio (0..1)
 * and the mouth opens with it (beaks swing their lower bill instead), exactly
 * the way a mascot talks. `ears` and `tail` are the two other parts an app
 * usually wants on a slider: −1 droops / tucks, +1 perks / lifts.
 */
import { registerChannel } from '../../core/channel/channel.ts';
import { FLUFFIES_FAMILY } from './fluffies.family.ts';

/** Live talking amplitude (mouth / jaw). */
export const FLUFFIES_SPEECH_CHANNEL = 'speech';
/** Ear mood: −1 droops, +1 perks. */
export const FLUFFIES_EARS_CHANNEL = 'ears';
/** Tail mood: −1 tucks, +1 lifts and wags faster. */
export const FLUFFIES_TAIL_CHANNEL = 'tail';

let done = false;
/** Register the family channels (idempotent). */
export function installFluffiesChannels(): void {
  if (done) return;
  done = true;
  registerChannel(
    {
      id: FLUFFIES_SPEECH_CHANNEL,
      label: 'Speech',
      description: 'Talking amplitude 0..1: opens the mouth (or the lower bill) in sync with audio',
      kind: 'level',
      min: 0,
      max: 1,
      rest: 0,
      settle: 0.05,
    },
    FLUFFIES_FAMILY,
  );
  registerChannel(
    {
      id: FLUFFIES_EARS_CHANNEL,
      label: 'Ears',
      description: '−1 droops the ears, +1 perks them',
      kind: 'level',
      min: -1,
      max: 1,
      rest: 0,
      settle: 0.5,
    },
    FLUFFIES_FAMILY,
  );
  registerChannel(
    {
      id: FLUFFIES_TAIL_CHANNEL,
      label: 'Tail',
      description: '−1 tucks the tail, +1 lifts it and wags faster',
      kind: 'level',
      min: -1,
      max: 1,
      rest: 0,
      settle: 0.6,
    },
    FLUFFIES_FAMILY,
  );
}
installFluffiesChannels();
