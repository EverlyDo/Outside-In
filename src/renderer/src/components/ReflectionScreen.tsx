/** Step 6: Final Reflection (spec §3). No AI interpretation is offered before the user writes. */
import { useState } from 'react';
import { AGENTS } from '@shared/agents';
import type { EmotionId } from '@shared/emotion-definitions';
import type { Message, Reflection } from '@shared/state';
import { colorToken } from '../avatars';
import { DreamBackdrop } from './CoverScreen';

export const REFLECTION_QUESTIONS: { key: keyof Reflection; label: string }[] = [
  { key: 'recognizedEmotions', label: 'What emotions do you recognize in your experience?' },
  { key: 'influence', label: 'How, if at all, might these emotions have influenced your interpretation?' },
  { key: 'currentUnderstanding', label: 'How do you understand the situation now?' },
];

export function ReflectionScreen({
  event,
  messages,
  initial,
  onBack,
  onSave,
  onEnd,
}: {
  event: string;
  messages: Message[];
  initial: Reflection | null;
  onBack: () => void;
  onSave: (r: Reflection) => Promise<boolean>;
  onEnd: (r: Reflection) => void;
}) {
  const [r, setR] = useState<Reflection>(initial ?? { recognizedEmotions: '', influence: '', currentUnderstanding: '' });
  const [savedAs, setSavedAs] = useState<string | null>(initial ? JSON.stringify(initial) : null);
  const [showConversation, setShowConversation] = useState(false);
  const dirty = savedAs !== JSON.stringify(r);
  const empty = !r.recognizedEmotions.trim() && !r.influence.trim() && !r.currentUnderstanding.trim();
  return (
    <main data-component="ReflectionScreen" className="paper-screen">
      <DreamBackdrop />
      <section className="paper" style={{ maxWidth: 1080 }}>
        <header className="paper-head">
          <h1>Your reflection</h1>
          <p>Look back at what you first wrote and at the conversation, then put it in your own words. There are no right answers, and you can leave any question blank.</p>
        </header>
        <div className="paper-body reflection-grid">
          <div>
            <div className="eyebrow">Your original experience</div>
            <blockquote className="quote">{event}</blockquote>
            <div style={{ marginTop: 18 }}>
              <button className="btn btn-small" aria-expanded={showConversation} onClick={() => setShowConversation(!showConversation)}>
                {showConversation ? 'Hide your conversation' : `Show your conversation (${messages.length})`}
              </button>
              {showConversation && (
                <div className="mini-history">
                  {messages.map((m) => (
                    <div key={m.id} className={`line${m.speaker === 'user' ? ' user' : ''}`} style={m.speaker === 'user' ? undefined : { ['--c' as string]: colorToken(m.speaker as EmotionId) }}>
                      <div className="line-head"><span className="who">{m.speaker === 'user' ? 'You' : AGENTS[m.speaker as EmotionId].name}</span></div>
                      <p>{m.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {REFLECTION_QUESTIONS.map((q, i) => (
              <div className="qa" key={q.key}>
                <label htmlFor={`rq-${q.key}`}>{i + 1}. {q.label}</label>
                <textarea id={`rq-${q.key}`} className="field" rows={3} value={r[q.key]} onChange={(e) => setR({ ...r, [q.key]: e.target.value })} />
              </div>
            ))}
          </div>
        </div>
        <footer className="paper-foot">
          <button className="btn btn-ghost" onClick={onBack}>← Back to Conversation</button>
          <span className="spacer" />
          {!dirty && savedAs && <span className="saved">Saved ✓</span>}
          <button className="btn" data-action="save" disabled={!dirty || empty} onClick={async () => { if (await onSave(r)) setSavedAs(JSON.stringify(r)); }}>
            Save Reflection
          </button>
          <button className="btn btn-primary" data-action="end" onClick={() => onEnd(r)}>End Session</button>
        </footer>
      </section>
    </main>
  );
}
