/**
 * Typed IPC boundary. Main owns keys, models and files; the renderer only draws
 * and reaches main through window.outsideIn (see src/preload/index.ts).
 */
import type { EmotionDefinition, EmotionId } from './emotion-definitions';
import type { Conditions, Reflection, Session, Utterance } from './state';

export const IPC = {
  getAppInfo: 'app:getInfo',
  getDefinitions: 'definitions:get',
  getConditions: 'conditions:get',
  checkText: 'safety:checkText',
  startSession: 'engine:startSession',
  submitEvent: 'engine:submitEvent',
  nextMoment: 'engine:nextMoment',
  intervene: 'engine:intervene',
  submitReflection: 'engine:submitReflection',
  closeSafety: 'engine:closeSafety',
} as const;

export interface AppInfo {
  definitionVersion: string;
  weakClaims: string[]; // must be [] — checked at startup
  platform: string;
  provider: string; // 'claude' | 'mock' — never the key
  model: string;
  logPath: string | null;
  conditionsPath: string;
}

export type TextCheckPoint = 'bubble' | 'event' | 'intervention' | 'reflection' | 'reaction';

export interface TextCheckResult {
  crisis: boolean;
  /** Detector that produced the result. 'stub' until the detection method is decided. */
  detector: string;
}

/** A line plus when, within its moment, its bubble rises. Delays never put two bubbles too close. */
export interface StagedUtterance {
  utterance: Utterance;
  delayMs: number;
}

export interface MomentResult {
  ok: boolean;
  crisis: boolean;
  utterances: StagedUtterance[];
  /** Every selected emotion has reacted at least once this round. */
  roundComplete: boolean;
  error?: string;
}

export type InterventionRequest =
  | { kind: 'ask_one'; targetEmotionId: EmotionId; text: string }
  | { kind: 'speak_all'; text: string }
  | { kind: 'pause' }
  | { kind: 'resume' };

/** What onboarding hands main; main assigns ids and applies the researcher conditions. */
export type SessionDraft = Pick<Session, 'userName' | 'userAvatar' | 'selectedEmotions' | 'voices'>;

export interface OutsideInApi {
  getAppInfo(): Promise<AppInfo>;
  getDefinitions(): Promise<Record<EmotionId, EmotionDefinition>>;
  getConditions(): Promise<Conditions>;
  checkText(point: TextCheckPoint, text: string): Promise<TextCheckResult>;
  startSession(draft: SessionDraft): Promise<{ session: Session; crisis: boolean }>;
  submitEvent(text: string): Promise<MomentResult>;
  nextMoment(): Promise<MomentResult>;
  intervene(req: InterventionRequest): Promise<MomentResult>;
  submitReflection(reflection: Reflection): Promise<{ crisis: boolean }>;
  closeSafety(): Promise<void>;
}
