/** Pieces of the conversation screen (spec §5): roster, question card, Wait!/Ask composer, history, reaction menu. */
import { useEffect, useRef, useState } from 'react';
import { AGENTS } from '@shared/agents';
import type { EmotionId } from '@shared/emotion-definitions';
import { REACTION_LABELS, type AgentState, type Message, type Reaction } from '@shared/state';
import { AVATARS, colorToken } from '../avatars';
import { STATE_LABEL } from './InnerSpaceCanvas';

export function EmotionRoster({ emotions, states, onAsk }: { emotions: EmotionId[]; states: Record<EmotionId, AgentState>; onAsk: (id: EmotionId) => void }) {
  return (
    <div className="roster" data-component="EmotionRoster">
      {emotions.map((id) => (
        <button key={id} className="roster-card" data-state={states[id]} style={{ ['--c' as string]: colorToken(id) }} onClick={() => onAsk(id)} title={`Ask ${AGENTS[id].name}`}>
          <img src={AVATARS[id]} alt="" />
          <span className="who">{AGENTS[id].name}</span>
          <span className="sr-only">{STATE_LABEL[states[id]]}</span>
        </button>
      ))}
    </div>
  );
}

/** An emotion asked the user something (Interaction Type B): Reply, Skip, Continue listening. */
export function QuestionCard({ question, onReply, onSkip }: { question: Message; onReply: (text: string) => void; onSkip: (mode: 'skip' | 'continue') => void }) {
  const [text, setText] = useState('');
  const id = question.speaker as EmotionId;
  return (
    <div className="world-card" data-component="QuestionCard" role="dialog" aria-label={`${AGENTS[id].name} asks you`}>
      <div className="card-title">
        <img src={AVATARS[id]} alt="" />
        <span className="eyebrow" style={{ color: 'var(--ink-2)' }}>{AGENTS[id].name} asks you</span>
      </div>
      <p className="question">{question.text}</p>
      <textarea className="field" rows={2} autoFocus value={text} placeholder="Answer in your own words…" onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && text.trim()) {
            e.preventDefault();
            onReply(text);
          }
        }}
      />
      <div className="row">
        <button className="btn btn-ghost btn-small" onClick={() => onSkip('continue')}>Continue listening</button>
        <button className="btn btn-small" onClick={() => onSkip('skip')}>Skip</button>
        <button className="btn btn-primary btn-small" data-action="reply" disabled={!text.trim()} onClick={() => onReply(text)}>Reply</button>
      </div>
    </div>
  );
}

/** Wait! (add context) or Ask an Emotion. Any emotion can be asked, active or not. */
export function ComposerCard({
  kind,
  emotion,
  emotions,
  onPick,
  onSend,
  onCancel,
}: {
  kind: 'wait' | 'ask';
  emotion: EmotionId | null;
  emotions: EmotionId[];
  onPick: (id: EmotionId) => void;
  onSend: (text: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { ref.current?.focus(); }, [emotion, kind]);
  const canSend = text.trim() && (kind === 'wait' || emotion);
  const placeholder =
    kind === 'wait'
      ? "What's missing, or what would you like to add?"
      : emotion
        ? `${AGENTS[emotion].name}, how do you see this situation?`
        : 'Pick an emotion to ask…';
  return (
    <div className="world-card" data-component="ComposerCard" data-kind={kind} role="dialog" aria-label={kind === 'wait' ? 'Add to the conversation' : 'Ask an emotion'}>
      <div className="card-title">
        <span className="eyebrow" style={{ color: 'var(--ink-2)' }}>{kind === 'wait' ? 'Wait! The conversation is paused' : 'Ask an emotion'}</span>
      </div>
      {kind === 'ask' && (
        <div className="targets">
          {emotions.map((id) => (
            <button key={id} className="chip" aria-pressed={emotion === id} onClick={() => onPick(id)} style={emotion === id ? { borderColor: colorToken(id) } : undefined}>
              {AGENTS[id].name}
            </button>
          ))}
        </div>
      )}
      <textarea ref={ref} className="field" rows={2} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onCancel();
          if (e.key === 'Enter' && !e.shiftKey && canSend) {
            e.preventDefault();
            onSend(text);
          }
        }}
      />
      <div className="row">
        <button className="btn btn-ghost btn-small" onClick={onCancel}>{kind === 'wait' ? 'Never mind, resume' : 'Cancel'}</button>
        <button className="btn btn-primary btn-small" data-action="send" disabled={!canSend} onClick={() => onSend(text)}>
          {kind === 'wait' ? 'Add to the conversation' : 'Ask'}
        </button>
      </div>
    </div>
  );
}

export function ReactionMenu({ value, onPick, onClose, style }: { value?: Reaction; onPick: (r: Reaction) => void; onClose: () => void; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    setTimeout(() => document.addEventListener('mousedown', down));
    document.addEventListener('keydown', key);
    ref.current?.querySelector('button')?.focus();
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [onClose]);
  return (
    <div ref={ref} className="reaction-menu" role="menu" data-component="ReactionMenu" style={style}>
      <span className="hint">How does this fit for you?</span>
      {(Object.keys(REACTION_LABELS) as Reaction[]).map((r) => (
        <button key={r} role="menuitemradio" aria-checked={value === r} aria-pressed={value === r} onClick={() => onPick(r)}>
          {REACTION_LABELS[r]}
        </button>
      ))}
    </div>
  );
}

const targetLabel = (m: Message) => {
  if (m.target === 'all') return m.speaker === 'user' ? 'to everyone' : '';
  if (m.target === 'user') return 'to you';
  return `to ${AGENTS[m.target].name}`;
};

export function ConversationHistory({
  messages,
  feedback,
  showReasons,
  onReact,
  onClose,
}: {
  messages: Message[];
  feedback: Record<string, Reaction>;
  showReasons: boolean;
  onReact: (m: Message, r: Reaction) => void;
  onClose?: () => void;
}) {
  const end = useRef<HTMLDivElement>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [messages.length]);
  return (
    <aside className="history" data-component="ConversationHistory" aria-label="Conversation history">
      {onClose && (
        <div className="history-head">
          <span className="eyebrow">Conversation</span>
          <button className="btn btn-ghost btn-small" onClick={onClose} aria-label="Hide conversation history">Hide ›</button>
        </div>
      )}
      <div className="history-list">
        {messages.length === 0 && <div className="history-empty">The emotions are gathering…</div>}
        {messages.map((m) => {
          const user = m.speaker === 'user';
          const r = feedback[m.id];
          return (
            <div key={m.id} className={`line${user ? ' user' : ''}`} data-speaker={m.speaker} style={user ? undefined : { ['--c' as string]: colorToken(m.speaker as EmotionId) }}>
              <div className="line-head">
                <span className="who">{user ? 'You' : AGENTS[m.speaker as EmotionId].name}</span>
                <span className="to">{targetLabel(m)}</span>
                {m.action === 'ask' && <span className="tag">question</span>}
                {m.action === 'answer' && <span className="tag">answer</span>}
                {m.action === 'intervene' && <span className="tag">Wait!</span>}
              </div>
              <p>{m.text}</p>
              {showReasons && m.directorReason && <div className="reason">director: {m.directorReason}</div>}
              {!user && (
                <div className="react-row" style={{ position: 'relative' }}>
                  {r && <span className="reaction-badge">{REACTION_LABELS[r]}</span>}
                  <button className="btn btn-ghost btn-small" style={{ fontSize: 14 }} aria-haspopup="menu" onClick={() => setMenuFor(menuFor === m.id ? null : m.id)}>
                    {r ? 'Change' : 'React'}
                  </button>
                  {menuFor === m.id && (
                    <ReactionMenu
                      value={r}
                      style={{ position: 'absolute', top: '100%', left: 0 }}
                      onClose={() => setMenuFor(null)}
                      onPick={(x) => {
                        setMenuFor(null);
                        onReact(m, x);
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
        <div ref={end} />
      </div>
    </aside>
  );
}
