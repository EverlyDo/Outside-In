/**
 * Renderer UI state. Holds routing (which screen), the 5-state machine and the session.
 * Session data is a copy for drawing; main stays the owner of anything saved to disk.
 */
import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import { INITIAL_MACHINE, transition, type AppEvent, type Machine, type Session, type Utterance } from '@shared/state';

export type Screen = 'onboarding' | 'main';

export interface UiState {
  screen: Screen;
  machine: Machine;
  session: Session | null;
  researcherOpen: boolean;
  log: Utterance[];
}

export type UiAction =
  | { type: 'ONBOARDING_DONE'; session: Session | null }
  | { type: 'TOGGLE_RESEARCHER' }
  | { type: 'MACHINE'; event: AppEvent };

export const INITIAL_UI: UiState = {
  screen: 'onboarding',
  machine: INITIAL_MACHINE,
  session: null,
  researcherOpen: false,
  log: [],
};

export function reducer(s: UiState, a: UiAction): UiState {
  switch (a.type) {
    case 'ONBOARDING_DONE':
      return { ...s, screen: 'main', session: a.session };
    case 'TOGGLE_RESEARCHER':
      return { ...s, researcherOpen: !s.researcherOpen };
    case 'MACHINE':
      return { ...s, machine: transition(s.machine, a.event) };
  }
}

const Ctx = createContext<{ state: UiState; dispatch: Dispatch<UiAction> } | null>(null);

export function StoreProvider({ children, initial = INITIAL_UI }: { children: ReactNode; initial?: UiState }) {
  const [state, dispatch] = useReducer(reducer, initial);
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore must be used inside StoreProvider');
  return c;
}
