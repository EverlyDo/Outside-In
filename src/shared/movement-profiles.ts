/**
 * Movement profiles: a staging choice, stored as configuration.
 * Kept apart from emotion-definitions.ts and never a claim about what an emotion is like.
 * Values are placeholders to be set by eye in a prototype (design doc, open decisions).
 */
import type { EmotionId } from './emotion-definitions';

export interface MovementProfile {
  speed: number; // px per second
  dwellTime: number; // ms pause between moves
  range: number; // 0..1 share of its own home zone it roams (zones never overlap)
}

export const MOVEMENT_PROFILES: Record<EmotionId, MovementProfile> = {
  joy: { speed: 50, dwellTime: 2000, range: 0.7 },
  sadness: { speed: 18, dwellTime: 4500, range: 0.3 },
  fear: { speed: 70, dwellTime: 900, range: 0.5 }, // doc: changes position often; kept to short, frequent moves
  disgust: { speed: 30, dwellTime: 3000, range: 0.4 },
  anger: { speed: 55, dwellTime: 2200, range: 0.6 },
};
