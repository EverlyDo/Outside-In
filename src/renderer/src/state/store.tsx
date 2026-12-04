/**
 * Renderer UI state. The orchestrator owns the real session; this holds what is on screen:
 * which screen, which lines have been shown, the prefetched line waiting to be shown, and open panels.
 */
import { useReducer } from 'react';
import type { EmotionId } from '@shared/emotion-definitions';
import type { AppInfo, ConversationView } from '@shared/ipc';
import { EMOTION_IDS } from '@shared/emotion-definitions';
import type { AgentState, Message, Reaction, Session } from '@shared/state';

export type Screen = 'cover' | 'welcome' | 'event' | 'conversation' | 'reflection' | 'ended';
export type Composer = null | { kind: 'wait' } | { kind: 'ask'; emotion: EmotionId | null };

export interface Queued {
  message: Message;
  view: ConversationView;
}

export interface UiState {
  screen: Screen;
  info: AppInfo | null;
  session: Session | null;
  event: string;
  /** Lines the user has seen, oldest first (user and emotions). */
  shown: Message[];
  /** Generated lines not shown yet (at most one: the prefetch). */
  queue: Queued[];
  /** The emotion line currently on stage, and whether its reading time is still running. */
  current: Message | null;
  displaying: boolean;
  view: ConversationView;
  paused: boolean;
  composer: Composer;
  feedback: Record<string, Reaction>;
  notice: string | null;
  safety: boolean;
  reflectionToastDismissed: boolean;
  /** The user pressed Start listening; until then the room is quiet. */
  started: boolean;
  /** The Guide card is open (pauses the conversation). */
  guide: boolean;
}

export type UiAction =
  | { type: 'INFO'; info: AppInfo }
  | { type: 'GO'; screen: Screen }
  | { type: 'SESSION'; session: Session }
  | { type: 'EVENT'; text: string; view: ConversationView }
  | { type: 'ENQUEUE'; item: Queued }
  | { type: 'SHOW' }
  | { type: 'DISPLAY_DONE' }
  | { type: 'USER_LINE'; message: Message; view: ConversationView }
  | { type: 'VIEW'; view: ConversationView }
  | { type: 'DROP_QUEUE' }
  | { type: 'PAUSE'; paused: boolean }
  | { type: 'COMPOSER'; composer: Composer }
  | { type: 'FEEDBACK'; messageId: string; reaction: Reaction }
  | { type: 'NOTICE'; notice: string | null }
  | { type: 'SAFETY'; open: boolean }
  | { type: 'DISMISS_REFLECTION_TOAST' }
  | { type: 'START_LISTENING' }
  | { type: 'GUIDE'; open: boolean }
  | { type: 'RESET' };

const EMPTY_VIEW: ConversationView = { activeEmotions: [], suggestReflection: false, pendingQuestionId: null, agentsPaused: false };

export const INITIAL_UI: UiState = {
  screen: 'cover',
  info: null,
  session: null,
  event: '',
  shown: [],
  queue: [],
  current: null,
  displaying: false,
  view: EMPTY_VIEW,
  paused: false,
  composer: null,
  feedback: {},
  notice: null,
  safety: false,
  reflectionToastDismissed: false,
  started: false,
  guide: false,
};

export function reducer(s: UiState, a: UiAction): UiState {
  switch (a.type) {
    case 'INFO':
      return { ...s, info: a.info };
    case 'GO':
      return { ...s, screen: a.screen };
    case 'SESSION':
      return { ...INITIAL_UI, info: s.info, screen: 'event', session: a.session };
    case 'EVENT':
      return { ...s, event: a.text, view: a.view, screen: 'conversation', started: false };
    case 'ENQUEUE':
      return { ...s, queue: [...s.queue, a.item] };
    case 'SHOW': {
      const [next, ...rest] = s.queue;
      if (!next) return s;
      return { ...s, queue: rest, current: next.message, displaying: true, shown: [...s.shown, next.message], view: next.view };
    }
    case 'DISPLAY_DONE':
      return { ...s, displaying: false };
    case 'USER_LINE':
      return { ...s, queue: [], shown: [...s.shown, a.message], view: a.view, composer: null, displaying: false };
    case 'VIEW':
      return { ...s, view: a.view };
    case 'DROP_QUEUE':
      return { ...s, queue: [] };
    case 'PAUSE':
      return { ...s, paused: a.paused };
    case 'COMPOSER':
      return { ...s, composer: a.composer };
    case 'FEEDBACK':
      return { ...s, feedback: { ...s.feedback, [a.messageId]: a.reaction } };
    case 'NOTICE':
      return { ...s, notice: a.notice };
    case 'SAFETY':
      return { ...s, safety: a.open, paused: a.open ? true : s.paused };
    case 'START_LISTENING':
      return { ...s, started: true, guide: false };
    case 'GUIDE':
      return { ...s, guide: a.open };
    case 'DISMISS_REFLECTION_TOAST':
      return { ...s, reflectionToastDismissed: true };
    case 'RESET':
      return { ...INITIAL_UI, info: s.info, screen: 'welcome' };
  }
}

export function useUiStore(initial: UiState = INITIAL_UI) {
  return useReducer(reducer, initial);
}

/** The next line may be generated now (it can be prepared before Start listening). */
export function canGenerate(s: UiState): boolean {
  return (
    s.screen === 'conversation' &&
    !s.paused &&
    !s.safety &&
    s.composer === null &&
    !s.view.pendingQuestionId &&
    !s.view.agentsPaused
  );
}

/** The conversation may move on by itself right now. */
export function canAdvance(s: UiState): boolean {
  return s.started && !s.guide && canGenerate(s);
}

export const lastAgentId = (s: UiState): string | null => [...s.shown].reverse().find((m) => m.speaker !== 'user')?.id ?? null;

/** Each emotion's state on the canvas (spec §4.2), derived from what is on stage. */
export function agentStates(s: UiState): Record<EmotionId, AgentState> {
  const out = {} as Record<EmotionId, AgentState>;
  const cur = s.current;
  const askTarget = s.composer?.kind === 'ask' ? s.composer.emotion : null;
  for (const id of EMOTION_IDS) {
    if (askTarget === id) out[id] = 'responding';
    else if (cur && cur.speaker === id && (s.displaying || cur.action === 'ask' || cur.action === 'pause')) {
      out[id] = cur.action === 'ask' ? 'asking' : cur.target === 'user' ? 'responding' : 'speaking';
    } else if (s.view.activeEmotions.includes(id)) out[id] = 'listening';
    else out[id] = 'observing';
  }
  return out;
}

/** How long a line stays on stage before the next one: long enough to read without rushing. */
export function readingMs(text: string): number {
  const perChar = /[가-힣]/.test(text) ? 140 : 75;
  return Math.max(5000, Math.min(14000, 3000 + text.length * perChar));
}

/** A breath between two lines, so the user can take each one in. */
export const BETWEEN_LINES_MS = 1600;
