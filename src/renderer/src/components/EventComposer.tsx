import { useState } from 'react';
import { useStore } from '../state/store';

/** Stub. Event input and sending; every send passes the crisis check first. */
export function EventComposer() {
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');

  async function send() {
    if (!text.trim()) return;
    const check = await window.outsideIn.checkText('event', text);
    dispatch({ type: 'MACHINE', event: { type: check.crisis ? 'CRISIS_DETECTED' : 'EVENT_SUBMITTED' } });
    if (!check.crisis) setText('');
  }

  return (
    <section data-component="EventComposer">
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Describe what happened, not what it means." />
      <button onClick={send} disabled={state.machine.state !== 'waiting'}>Send</button>
    </section>
  );
}
