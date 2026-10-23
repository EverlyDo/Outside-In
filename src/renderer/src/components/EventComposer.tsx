import { useState } from 'react';
import type { AppState } from '@shared/state';

export function EventComposer({ appState, onSubmit }: { appState: AppState; onSubmit: (eventText: string) => void }) {
  const [text, setText] = useState('');
  function send() {
    if (!text.trim()) return;
    onSubmit(text);
    setText('');
  }
  
  if (appState !== 'waiting') return null;

  return (
    <section data-component="EventComposer" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
      <textarea 
        value={text} 
        onChange={(e) => setText(e.target.value)} 
        placeholder="Describe what happened, do not interpret..." 
        style={{ flex: 1, padding: '10px', border: '1px solid var(--border-default)', borderRadius: '6px', resize: 'none', height: '40px' }}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
      />
      <button 
        onClick={send} 
        disabled={appState !== 'waiting'}
        style={{ padding: '10px 20px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer', height: '40px', alignSelf: 'flex-start' }}
      >
        Submit Event
      </button>
    </section>
  );
}
