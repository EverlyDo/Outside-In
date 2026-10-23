export function SafetyOverlay({ isVisible, onDismiss }: { isVisible: boolean; onDismiss: () => void }) {
  if (!isVisible) return null;
  return (
    <div data-component="SafetyOverlay" role="alertdialog" aria-modal="true" style={{ 
      position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.85)',
      display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
      color: 'white', textAlign: 'center', padding: '40px'
    }}>
      <h2 style={{ color: 'white', borderBottom: 'none' }}>Safety Notice</h2>
      <p style={{ maxWidth: '400px', fontSize: '18px', lineHeight: '1.5' }}>
        We detected content that suggests you might be in distress.
      </p>
      <p style={{ maxWidth: '400px', fontSize: '16px', lineHeight: '1.5', color: '#ddd' }}>
        Please remember that you are not alone. Support is available.
      </p>
      <p style={{ maxWidth: '400px', fontSize: '16px', lineHeight: '1.5', color: '#ddd' }}>
        Call the National Crisis Line at <strong>988</strong>.
      </p>
      <button 
        onClick={onDismiss}
        style={{ marginTop: '20px', padding: '10px 20px', borderRadius: '6px', background: '#333', color: 'white', border: '1px solid #555', cursor: 'pointer' }}
      >
        I understand, close panel
      </button>
    </div>
  );
}
