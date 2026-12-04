export function SafetyOverlay({ isVisible, onDismiss }: { isVisible: boolean; onDismiss: () => void }) {
  if (!isVisible) return null;
  return (
    <div data-component="SafetyOverlay" role="alertdialog" aria-modal="true" aria-labelledby="safety-title" style={{
      position: 'fixed', inset: 0, zIndex: 5000, background: 'rgba(25,12,30,.88)', display: 'flex', flexDirection: 'column',
      justifyContent: 'center', alignItems: 'center', color: 'white', textAlign: 'center', padding: 40,
    }}>
      <h2 id="safety-title" style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', fontWeight: 'normal', fontSize: 40, margin: '0 0 12px' }}>Let&rsquo;s pause here.</h2>
      <p style={{ maxWidth: 440, fontSize: 18, lineHeight: 1.5 }}>Something you wrote suggests you might be going through a lot right now. The conversation has stopped.</p>
      <p style={{ maxWidth: 440, fontSize: 16, lineHeight: 1.5, color: '#ddd' }}>You are not alone, and support is available. If you are in the U.S., you can call or text <strong>988</strong> (Suicide &amp; Crisis Lifeline). Elsewhere, please contact your local emergency number.</p>
      <button className="btn" onClick={onDismiss} style={{ marginTop: 20 }}>I understand, close</button>
    </div>
  );
}
