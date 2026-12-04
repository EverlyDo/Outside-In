/**
 * Typed IPC boundary. Main owns keys, models and files; the renderer only draws
 * and reaches main through window.outsideIn (src/preload/index.ts, or src/web/local-api.ts in the web demo).
 */
import type { EmotionId } from './emotion-definitions';
import type { Conditions, Message, Reaction, Reflection, Session } from './state';

export const IPC = {
  getAppInfo: 'app:getInfo',
  startSession: 'session:start',
  submitEvent: 'session:submitEvent',
  step: 'session:step',
  intervene: 'session:intervene',
  answer: 'session:answer',
  skipQuestion: 'session:skipQuestion',
  askEmotion: 'session:askEmotion',
  feedback: 'session:feedback',
  setPaused: 'session:setPaused',
  setReflecting: 'session:setReflecting',
  saveReflection: 'session:saveReflection',
  endSession: 'session:end',
  closeSafety: 'session:closeSafety',
  exportLog: 'session:exportLog',
} as const;

export interface AppInfo {
  promptVersion: string;
  platform: string;
  provider: string; // 'openai' | 'mock' — never the key
  model: string;
  logPath: string | null;
  conditions: Conditions;
  providerNote: string | null;
}

export type TextCheckPoint = 'event' | 'intervention' | 'answer' | 'ask' | 'reflection' | 'agent';

export interface TextCheckResult {
  crisis: boolean;
  /** Detector that produced the result. 'stub' until the detection method is decided. */
  detector: string;
}

/** Live state the renderer needs after every call. */
export interface ConversationView {
  activeEmotions: EmotionId[];
  /** The Reflect step can be offered (spec §6.3 "충분한 탐색 진행"). */
  suggestReflection: boolean;
  /** Question an emotion asked the user that is still waiting, if any. */
  pendingQuestionId: string | null;
  /** An emotion chose to pause; the conversation waits until the user steps in or chooses Continue listening. */
  agentsPaused: boolean;
}

export interface StepResult {
  ok: boolean;
  crisis: boolean;
  /** The user stepped in while this line was being generated; it was dropped. */
  stale?: boolean;
  message?: Message;
  view?: ConversationView;
  error?: string;
}

export interface UserInputResult {
  ok: boolean;
  crisis: boolean;
  message?: Message;
  /** Generated lines that had not been shown yet and were dropped because the user stepped in. */
  discarded?: string[];
  view?: ConversationView;
  error?: string;
}

/** lastShownId: the newest agent line the user has actually seen. Anything generated after it is discarded. */
export interface InterveneRequest {
  text: string;
  lastShownId: string | null;
}
export interface AskEmotionRequest {
  emotion: EmotionId;
  text: string;
  lastShownId: string | null;
}
export interface AnswerRequest {
  questionId: string;
  text: string;
}
export interface SkipRequest {
  /** The open question, or null when continuing after a pause the emotions chose. */
  questionId: string | null;
  /** 'skip' = the Skip button, 'continue' = Continue listening. Both leave the question unanswered. */
  mode: 'skip' | 'continue';
}

export interface FeedbackRequest {
  messageId: string;
  reaction: Reaction;
  lastShownId: string | null;
}

export interface SessionDraft {
  userAvatar: string;
  researchConsent: boolean;
}

export interface OutsideInApi {
  getAppInfo(): Promise<AppInfo>;
  startSession(draft: SessionDraft): Promise<{ session: Session }>;
  submitEvent(text: string): Promise<UserInputResult>;
  /** Generate the next line of the conversation. */
  step(): Promise<StepResult>;
  intervene(req: InterveneRequest): Promise<UserInputResult>;
  answer(req: AnswerRequest): Promise<UserInputResult>;
  skipQuestion(req: SkipRequest): Promise<UserInputResult>;
  askEmotion(req: AskEmotionRequest): Promise<UserInputResult>;
  feedback(req: FeedbackRequest): Promise<UserInputResult>;
  setPaused(paused: boolean): Promise<void>;
  /** Opening (true) or leaving (false) the reflection screen. */
  setReflecting(open: boolean): Promise<void>;
  saveReflection(reflection: Reflection): Promise<{ ok: boolean; crisis: boolean }>;
  endSession(): Promise<void>;
  closeSafety(): Promise<void>;
  /** The session's research log as JSON Lines ('' when the participant did not consent). */
  exportLog(): Promise<string>;
}
