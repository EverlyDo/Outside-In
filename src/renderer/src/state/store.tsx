/**
 * Renderer UI state, owned by App and passed down as props (Planner's component map).
 * Holds routing (which screen), the 5-state machine and the session. Main stays the owner of anything saved to disk.
 */
import { useReducer } from 'react';
import type { EmotionId } from '@shared/emotion-definitions';
import {
  DEFAULT_CONDITIONS,
  INITIAL_MACHINE,
  transition,
  type AppEvent,
  type Conditions,
  type Machine,
  type Session,
  type Utterance,
} from '@shared/state';

export type Screen = 'onboarding' | 'main';

export interface UiState {
  screen: Screen;
  machine: Machine;
  session: Session | null;
  log: Utterance[];
  activeTarget: EmotionId | null;
}

export type UiAction =
  | { type: 'ONBOARDING_DONE'; session: Session }
  | { type: 'MACHINE'; event: AppEvent }
  | { type: 'SET_TARGET'; emotionId: EmotionId | null }
  | { type: 'SET_CONDITION'; key: keyof Conditions; value: Conditions[keyof Conditions] };

export const INITIAL_UI: UiState = {
  screen: 'onboarding',
  machine: INITIAL_MACHINE,
  session: null,
  log: [],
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
      return { ...s, session: { ...s.session, conditions: { ...s.session.conditions, [a.key]: a.value } } };
  }
}

export function useUiStore(initial: UiState = INITIAL_UI) {
  return useReducer(reducer, initial);
}

export function createSession(p: Pick<Session, 'userName' | 'userAvatar' | 'selectedEmotions'>): Session {
  return {
    id: crypto.randomUUID(),
    participantId: crypto.randomUUID(),
    startedAt: new Date().toISOString(),
    conditions: DEFAULT_CONDITIONS,
    definitionVersion: DEFAULT_CONDITIONS.definitionVersion,
    voices: [],
    rounds: [],
    ...p,
  };
}
