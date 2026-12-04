/** Step 2: Describe an Event (spec §3). Free text only: no emotion picking, no event/interpretation split. */
import { useState } from 'react';
import { DreamBackdrop } from './CoverScreen';

export const EVENT_PLACEHOLDER = 'I shared an idea during a meeting, and everyone went quiet. I think I ruined the atmosphere.';

export function EventScreen({ onSubmit, busy }: { onSubmit: (text: string) => void; busy: boolean }) {
  const [text, setText] = useState('');
  const ready = text.trim().length > 0 && !busy;
  return (
    <main data-component="EventScreen" className="paper-screen">
      <DreamBackdrop />
      <section className="paper" style={{ maxWidth: 760 }}>
        <header className="paper-head">
          <h1>What&rsquo;s on your mind?</h1>
          <p>Describe a recent experience you&rsquo;d like to reflect on.</p>
        </header>
        <div className="paper-body">
          <label className="sr-only" htmlFor="event-text">Your experience</label>
          <textarea
            id="event-text"
            className="field"
            rows={6}
            autoFocus
            value={text}
            placeholder={EVENT_PLACEHOLDER}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && ready) onSubmit(text);
            }}
          />
          <p style={{ margin: 0, color: 'var(--ink-3)', fontSize: 13 }}>Write it however it comes. You can add more, correct the emotions, or skip any question later.</p>
        </div>
        <footer className="paper-foot">
          <span className="spacer" />
          <button className="btn btn-primary" data-action="enter" disabled={!ready} onClick={() => onSubmit(text)}>
            {busy ? 'Opening…' : 'Enter your inner world'}
          </button>
        </footer>
      </section>
    </main>
  );
}
