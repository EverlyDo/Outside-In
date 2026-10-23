import { useStore } from '../state/store';

/** Stub. Ask one, speak to all, and pause in one row. */
export function InterventionBar() {
  const { state, dispatch } = useStore();
  const s = state.machine.state;
  return (
    <section data-component="InterventionBar">
      <span>InterventionBar (stub) · state: {s}</span>
      {s === 'reacting' && <button onClick={() => dispatch({ type: 'MACHINE', event: { type: 'PAUSE' } })}>Pause</button>}
      {s === 'paused' && <button onClick={() => dispatch({ type: 'MACHINE', event: { type: 'RESUME' } })}>Resume</button>}
      <button onClick={() => dispatch({ type: 'TOGGLE_RESEARCHER' })}>Researcher</button>
    </section>
  );
}
