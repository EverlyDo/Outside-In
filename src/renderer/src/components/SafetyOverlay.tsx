import { useStore } from '../state/store';

/** Stub. Support information over everything; cannot be bypassed until closed. Content is an open decision. */
export function SafetyOverlay() {
  const { dispatch } = useStore();
  return (
    <div data-component="SafetyOverlay" role="alertdialog" aria-modal="true" style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.6)' }}>
      <p>SafetyOverlay (stub)</p>
      <button onClick={() => dispatch({ type: 'MACHINE', event: { type: 'SAFETY_CLOSED' } })}>Close</button>
    </div>
  );
}
