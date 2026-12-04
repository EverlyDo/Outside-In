/**
 * Outside In, runtime state model (System Specification §6).
 * The orchestrator (main process, or the browser in the web demo) owns the live Session; the renderer gets snapshots.
 */
import { EMOTION_IDS, type EmotionId } from './emotion-definitions';

export type SpeakerId = 'user' | EmotionId;
export type Target = 'user' | 'all' | EmotionId;

/** What an emotion does in one line (spec §6.2). */
export type AgentAction = 'share' | 'respond' | 'ask' | 'pause';
/** How the user entered the conversation: Wait!, answering an emotion's question, or Ask an Emotion. */
export type UserAction = 'intervene' | 'answer' | 'ask_emotion';

export interface Message {
  id: string;
  at: string; // ISO time
  speaker: SpeakerId;
  target: Target;
  action: AgentAction | UserAction;
  text: string;
  /** Message this one answers (the user line it responds to, the question it answers, ...). */
  inReplyTo: string | null;
  /** Agent lines only: the line waits for the user before the conversation goes on. */
  awaitUserResponse?: boolean;
  /** Agent lines only, for the research log. */
  model?: string;
  systemPromptHash?: string;
  directorReason?: string;
}

export type SessionPhase = 'simulation' | 'exploration' | 'reflection';

/** Everything the emotion agents share (spec §6.1). */
export interface SharedContext {
  originalEvent: string;
  conversationHistory: Message[];
  userProvidedContext: string[];
  endorsedInterpretations: string[];
  rejectedInterpretations: string[];
  unresolvedQuestions: string[];
  activeEmotions: EmotionId[];
  sessionPhase: SessionPhase;
}

/** Reaction feedback on a single line (spec §5.4). */
export type Reaction = 'feel' | 'not_quite' | 'new' | 'reject';
export const REACTION_LABELS: Record<Reaction, string> = {
  feel: "That's how I feel.",
  not_quite: 'Not quite.',
  new: "I hadn't thought of that.",
  reject: "That's not how I feel.",
};

export interface Feedback {
  messageId: string;
  emotion: EmotionId;
  reaction: Reaction;
  at: string;
}

/** Final reflection, in the user's own words (spec §3 Step 6). Any field may be empty. */
export interface Reflection {
  recognizedEmotions: string;
  influence: string;
  currentUnderstanding: string;
}

export interface ActivationRecord {
  at: string;
  activeEmotions: EmotionId[];
  reason: string;
}

/** Researcher conditions, set before a session and recorded with it (spec §6.3 defaults). */
export interface Conditions {
  allowedEmotions: EmotionId[];
  /** Active emotions when a session starts (spec: 1 to 3). */
  maxInitialActive: number;
  /** Active emotions at any later point. */
  maxActive: number;
  /** Agent lines before the first question to the user (spec: after 2 to 3). */
  firstQuestionAfter: number;
  /** Agent lines in a row without user input before the emotions ask or pause. */
  maxAgentTurnsWithoutUser: number;
  /** Agent lines before the Reflect option is offered (needs at least one user input too). */
  suggestReflectionAfter: number;
  /** Most lines one emotion may say in a row. */
  maxConsecutiveTurns: number;
}

export const DEFAULT_CONDITIONS: Conditions = {
  allowedEmotions: [...EMOTION_IDS],
  maxInitialActive: 3,
  maxActive: 4,
  firstQuestionAfter: 2,
  maxAgentTurnsWithoutUser: 4,
  suggestReflectionAfter: 10,
  maxConsecutiveTurns: 3,
};

export interface Session {
  id: string;
  participantId: string; // separate from anything the user types
  startedAt: string;
  endedAt: string | null;
  userAvatar: string;
  /** Participant consent to store this session for research (spec §9). Without it nothing is written to disk. */
  researchConsent: boolean;
  promptVersion: string;
  conditions: Conditions;
  context: SharedContext;
  feedback: Feedback[];
  activationHistory: ActivationRecord[];
  reflection: Reflection | null;
}

export function emptyContext(): SharedContext {
  return {
    originalEvent: '',
    conversationHistory: [],
    userProvidedContext: [],
    endorsedInterpretations: [],
    rejectedInterpretations: [],
    unresolvedQuestions: [],
    activeEmotions: [],
    sessionPhase: 'simulation',
  };
}

/** Visual/behavioural state of one emotion on the canvas (spec §4.2). */
export type AgentState = 'observing' | 'listening' | 'speaking' | 'asking' | 'responding';
