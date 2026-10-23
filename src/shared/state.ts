/**
 * Outside In, state model (design doc: "Architecture and state model").
 * Four records hold the state: Session, Round, Utterance, Intervention.
 * The app moves between five states; 'safety' can be entered from any of them.
 */
import type { EmotionId, PersonalVoice } from './emotion-definitions';

/**
 * Field names follow Planner's design/component-map.md "Core Types". Fields beyond that list
 * (ids, timestamps, model, systemPromptHash, ...) are what the research log needs.
 */

/** Researcher conditions, set before a session starts and recorded with it. */
export interface Conditions {
  definitionVersion: string;
  personalizationEnabled: boolean;
  maxRounds: number; // default 3
  autoAdvance: boolean; // false (manual) is the default
  showEvidenceChips: boolean;
  fixedNeutralSceneId: string | null;
  allowedEmotions: EmotionId[];
}

export interface Session extends Conditions {
  userName: string; // display only
  userAvatar: string;
  id: string;
  participantId: string; // assigned separately from the chosen name
  startedAt: string; // ISO time
  selectedEmotions: EmotionId[];
  voices: PersonalVoice[];
  rounds: Round[];
}

export interface Round {
  eventText: string;
  utterances: Utterance[];
  id: string;
  index: number;
  interventions: Intervention[];
  reflection: Reflection | null;
}

export type SpeakerId = 'user' | EmotionId;

export interface Utterance {
  id: string;
  speakerId: SpeakerId;
  text: string;
  /** Path of the definition item the line came from, e.g. "fear.appraisal.certainty". Absent for user lines. */
  definitionItem?: string;
  definitionVersion?: string;
  at: string;
  /** Reaction this line responds to, if the engine decided it refers to one. */
  inReplyTo: string | null;
  model: string | null;
  systemPromptHash: string | null;
}

/** 'resume' is logged alongside 'pause' (design doc: pauses and resumes are logged). */
export type InterventionKind = 'ask_one' | 'speak_all' | 'pause' | 'resume';

export interface Intervention {
  kind: InterventionKind;
  targetEmotionId?: EmotionId; // set for ask_one
  text?: string;
  id: string;
  at: string;
}

export interface Reflection {
  thirdPersonSentence: string;
  keptLine: string; // may be empty
}

// ---- 5-state machine -------------------------------------------------------

export type AppState = 'waiting' | 'reacting' | 'paused' | 'safety' | 'reflection';

export type AppEvent =
  | { type: 'EVENT_SUBMITTED' }
  | { type: 'MOMENT_DONE' }
  | { type: 'ROUND_COMPLETE' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'REFLECTION_DONE' }
  | { type: 'CRISIS_DETECTED' }
  | { type: 'SAFETY_CLOSED' };

export interface Machine {
  state: AppState;
  /** State to return to when the safety overlay is closed. */
  beforeSafety: Exclude<AppState, 'safety'> | null;
}

export const INITIAL_MACHINE: Machine = { state: 'waiting', beforeSafety: null };

const TABLE: Record<Exclude<AppState, 'safety'>, Partial<Record<AppEvent['type'], AppState>>> = {
  waiting: { EVENT_SUBMITTED: 'reacting' },
  reacting: { PAUSE: 'paused', ROUND_COMPLETE: 'reflection', MOMENT_DONE: 'reacting' },
  paused: { RESUME: 'reacting' },
  reflection: { REFLECTION_DONE: 'waiting' },
};

/** Pure transition. Unknown events leave the machine unchanged. Safety wins from any state. */
export function transition(m: Machine, e: AppEvent): Machine {
  if (e.type === 'CRISIS_DETECTED') {
    return m.state === 'safety' ? m : { state: 'safety', beforeSafety: m.state };
  }
  if (m.state === 'safety') {
    // Movement and reactions stay stopped after a crisis: return to paused, never straight into reacting.
    if (e.type !== 'SAFETY_CLOSED') return m;
    const back = m.beforeSafety === 'reacting' ? 'paused' : (m.beforeSafety ?? 'waiting');
    return { state: back, beforeSafety: null };
  }
  const next = TABLE[m.state][e.type];
  return next ? { state: next, beforeSafety: null } : m;
}

export const DEFAULT_CONDITIONS: Conditions = {
  definitionVersion: '1.2.0',
  personalizationEnabled: true,
  maxRounds: 3,
  autoAdvance: false,
  showEvidenceChips: false,
  fixedNeutralSceneId: null,
  allowedEmotions: ['joy', 'sadness', 'fear', 'disgust', 'anger'],
};
