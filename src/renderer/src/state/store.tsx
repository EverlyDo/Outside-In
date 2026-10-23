/**
 * Renderer UI state, owned by App and passed down as props (Planner's component map).
 * Holds routing, the 5-state machine and a drawing copy of the session; main owns the real one.
 */
import { useReducer } from 'react';
import type { EmotionId } from '@shared/emotion-definitions';
import type { StagedUtterance } from '@shared/ipc';
import { DEFAULT_CONDITIONS, INITIAL_MACHINE, transition, type AppEvent, type Machine, type Session, type Utterance } from '@shared/state';

export type Screen = 'onboarding' | 'main';

export interface UiState {
  screen: Screen;
  machine: Machine;
  session: Session | null;
  log: Utterance[];
  currentEvent: string | null;
  /** Lines of the current round, in the order their bubbles rose. */
  roundLines: Utterance[];
  /** Lines of the current moment still waiting to rise, earliest first. */
  pending: StagedUtterance[];
  /** delayMs of the last bubble that rose in this moment. */
  momentClock: number;
  roundComplete: boolean;
  activeTarget: EmotionId | null;
}

export type UiAction =
  | { type: 'ONBOARDING_DONE'; session: Session }
  | { type: 'MACHINE'; event: AppEvent }
  | { type: 'SET_TARGET'; emotionId: EmotionId | null }
  | { type: 'SET_CONDITION'; key: keyof Session; value: Session[keyof Session] }
  | { type: 'NEW_EVENT'; text: string }
  | { type: 'MOMENT'; utterances: StagedUtterance[]; roundComplete: boolean }
  | { type: 'REVEAL' }
  | { type: 'CLEAR_PENDING' };

export const INITIAL_UI: UiState = {
  screen: 'onboarding',
  machine: INITIAL_MACHINE,
  session: null,
  log: [],
  currentEvent: null,
  roundLines: [],
  pending: [],
  momentClock: 0,
  roundComplete: false,
  activeTarget: null,
};

export function reducer(s: UiState, a: UiAction): UiState {
  switch (a.type) {
    case 'ONBOARDING_DONE':
      return { ...s, screen: 'main', session: a.session };
    case 'MACHINE':
      return { ...s, machine: transition(s.machine, a.event) };
    case 'SET_TARGET':
      return { ...s, activeTarget: a.emotionId };
    case 'SET_CONDITION':
      if (!s.session) return s;
      return { ...s, session: { ...s.session, [a.key]: a.value } };
    case 'NEW_EVENT':
      return { ...s, currentEvent: a.text, roundLines: [], pending: [], roundComplete: false };
    case 'MOMENT':
      return {
        ...s,
        pending: [...s.pending, ...[...a.utterances].sort((x, y) => x.delayMs - y.delayMs)],
        momentClock: 0,
        roundComplete: a.roundComplete,
      };
    case 'REVEAL': {
      const [first, ...rest] = s.pending;
      if (!first) return s;
      return { ...s, pending: rest, momentClock: first.delayMs, log: [...s.log, first.utterance], roundLines: [...s.roundLines, first.utterance] };
    }
    case 'CLEAR_PENDING':
      return { ...s, pending: [] };
  }
}

export function useUiStore(initial: UiState = INITIAL_UI) {
  return useReducer(reducer, initial);
}

/** Draft session from onboarding. Main replaces ids and conditions when the session starts. */
export function createSession(p: Pick<Session, 'userName' | 'userAvatar' | 'selectedEmotions'>): Session {
  return {
    id: '',
    participantId: '',
    startedAt: '',
    ...DEFAULT_CONDITIONS,
    voices: [],
    rounds: [],
    ...p,
  };
}
