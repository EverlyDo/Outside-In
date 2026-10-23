/**
 * Typed IPC boundary. Main owns keys, models and files; the renderer only draws
 * and reaches main through window.outsideIn (see src/preload/index.ts).
 */
import type { EmotionDefinition, EmotionId } from './emotion-definitions';

export const IPC = {
  getAppInfo: 'app:getInfo',
  getDefinitions: 'definitions:get',
  checkText: 'safety:checkText',
} as const;

export interface AppInfo {
  definitionVersion: string;
  weakClaims: string[]; // must be [] — checked at startup
  platform: string;
}

export type TextCheckPoint = 'bubble' | 'event' | 'intervention' | 'reflection' | 'reaction';

export interface TextCheckResult {
  crisis: boolean;
  /** Detector that produced the result. 'stub' until the detection method is decided. */
  detector: string;
}

export interface OutsideInApi {
  getAppInfo(): Promise<AppInfo>;
  getDefinitions(): Promise<Record<EmotionId, EmotionDefinition>>;
  checkText(point: TextCheckPoint, text: string): Promise<TextCheckResult>;
}
