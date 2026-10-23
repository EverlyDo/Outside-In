import { describe, expect, it } from 'vitest';
import { INITIAL_MACHINE, transition, type AppEvent, type AppState, type Machine } from '@shared/state';

const run = (events: AppEvent['type'][], m: Machine = INITIAL_MACHINE) =>
  events.reduce((acc, type) => transition(acc, { type } as AppEvent), m);

describe('5-state machine', () => {
  it('walks waiting → reacting → paused → reacting → reflection → waiting', () => {
    expect(run(['EVENT_SUBMITTED']).state).toBe('reacting');
    expect(run(['EVENT_SUBMITTED', 'PAUSE']).state).toBe('paused');
    expect(run(['EVENT_SUBMITTED', 'PAUSE', 'RESUME', 'ROUND_COMPLETE']).state).toBe('reflection');
    expect(run(['EVENT_SUBMITTED', 'ROUND_COMPLETE', 'REFLECTION_DONE']).state).toBe('waiting');
  });

  it('reaches safety from every state', () => {
    const states: AppState[] = ['waiting', 'reacting', 'paused', 'reflection', 'safety'];
    for (const s of states) {
      expect(transition({ state: s, beforeSafety: null }, { type: 'CRISIS_DETECTED' }).state).toBe('safety');
    }
  });

  it('ignores everything but SAFETY_CLOSED in safety, and never resumes reacting directly', () => {
    const m = run(['EVENT_SUBMITTED', 'CRISIS_DETECTED']);
    expect(run(['RESUME', 'ROUND_COMPLETE'], m).state).toBe('safety');
    expect(run(['SAFETY_CLOSED'], m).state).toBe('paused');
    expect(run(['CRISIS_DETECTED', 'SAFETY_CLOSED']).state).toBe('waiting');
  });
});
