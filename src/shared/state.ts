/**
 * Outside In, state model (design doc: "Architecture and state model").
 * Four records hold the state: Session, Round, Utterance, Intervention.
 * The app moves between five states; 'safety' can be entered from any of them.
 */
import type { EmotionId, PersonalVoice } from './emotion-definitions';

export type AdvanceMode = 'manual' | 'auto';

/** Researcher conditions, set before a session starts and recorded with it. */
export interface Conditions {
  definitionVersion: string;
  personalization: boolean;
  maxRounds: number; // default 3
  allowedEmotions: EmotionId[];
  advanceMode: AdvanceMode; // manual is the default
  showEvidenceChips: boolean;
  fixedScenarioId: string | null;
}

export interface Session {
  id: string;
  participantId: string; // assigned separately from the chosen name
  startedAt: string; // ISO time
  conditions: Conditions;
  definitionVersion: string;
  userName: string; // display only
  userAvatar: string;
  selectedEmotions: EmotionId[];
  voices: PersonalVoice[];
  rounds: Round[];
}

export interface Round {
  id: string;
  index: number;
  eventText: string;
  utterances: Utterance[];
  interventions: Intervention[];
  reflection: Reflection | null;
}

export type Speaker = { kind: 'emotion'; emotionId: EmotionId } | { kind: 'user' };

export interface Utterance {
  id: string;
  at: string;
  speaker: Speaker;
  text: string;
  /** Path of the definition item the line came from, e.g. "fear.appraisal.certainty". Null for user lines. */
  definitionItem: string | null;
  definitionVersion: string;
  /** Reaction this line responds to, if the engine decided it refers to one. */
  inReplyTo: string | null;
  model: string | null;
  systemPromptHash: string | null;
}

export type InterventionKind = 'askOne' | 'speakToAll' | 'pause' | 'resume';

export interface Intervention {
  id: string;
  at: string;
  kind: InterventionKind;
  target: EmotionId | null; // set for askOne
  text: string | null;
}

export interface Reflection {
  thirdPersonSentence: string;
  lineToKeep: string; // may be empty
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
  personalization: true,
  maxRounds: 3,
  allowedEmotions: ['joy', 'sadness', 'fear', 'disgust', 'anger'],
  advanceMode: 'manual',
  showEvidenceChips: false,
  fixedScenarioId: null,
};
