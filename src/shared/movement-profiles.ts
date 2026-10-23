/**
 * Movement profiles: a staging choice, stored as configuration.
 * Kept apart from emotion-definitions.ts and never a claim about what an emotion is like.
 * Values are placeholders to be set by eye in a prototype (design doc, open decisions).
 */
import type { EmotionId } from './emotion-definitions';

export interface MovementProfile {
  speed: number; // px per second
  dwellMs: number; // pause between moves
  range: number; // 0..1 share of the canvas it roams
}

export const MOVEMENT_PROFILES: Record<EmotionId, MovementProfile> = {
  joy: { speed: 90, dwellMs: 1200, range: 0.7 },
  sadness: { speed: 30, dwellMs: 3000, range: 0.3 },
  fear: { speed: 140, dwellMs: 500, range: 0.9 }, // doc: changes position often, crosses the space
  disgust: { speed: 60, dwellMs: 2000, range: 0.4 },
  anger: { speed: 110, dwellMs: 1500, range: 0.5 },
};
