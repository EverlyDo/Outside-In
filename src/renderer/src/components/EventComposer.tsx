import { useState } from 'react';
import type { AppState } from '@shared/state';

/** Stub. Event input and sending. The parent runs the crisis check in onSubmit. */
export function EventComposer({ appState, onSubmit }: { appState: AppState; onSubmit: (eventText: string) => void }) {
  const [text, setText] = useState('');
  function send() {
    if (!text.trim()) return;
    onSubmit(text);
    setText('');
  }
  return (
    <section data-component="EventComposer">
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Describe what happened, not what it means." />
      <button onClick={send} disabled={appState !== 'waiting'}>Send</button>
    </section>
  );
}
