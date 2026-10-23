/** Stub. Support information over everything; cannot be bypassed until dismissed. Content is an open decision. */
export function SafetyOverlay({ isVisible, onDismiss }: { isVisible: boolean; onDismiss: () => void }) {
  if (!isVisible) return null;
  return (
    <div data-component="SafetyOverlay" role="alertdialog" aria-modal="true" style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.6)' }}>
      <p>SafetyOverlay (stub)</p>
      <button onClick={onDismiss}>Close</button>
    </div>
  );
}
