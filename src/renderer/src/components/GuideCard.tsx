/** Short tutorial: what each control does. Shown before the conversation starts and from the Guide button. */
const ITEMS: { label: string; className: string; text: string }[] = [
  { label: 'Wait!', className: 'btn btn-wait btn-small', text: 'Pause the emotions and add something they are missing.' },
  { label: 'Ask an Emotion', className: 'btn btn-small', text: 'Ask any emotion a question. You can also click a character.' },
  { label: 'Pause', className: 'btn btn-small', text: 'Stop the conversation, and resume when you are ready.' },
  { label: 'Speech bubble', className: 'guide-bubble', text: 'Click a bubble to say how it fits you, or that it does not.' },
  { label: 'Reflect', className: 'btn btn-small', text: 'When you are ready, write your own reflection. It lights up once you have explored a while.' },
];

export function GuideCard({ intro, onDone }: { intro: boolean; onDone: () => void }) {
  return (
    <div className="world-card guide" data-component="GuideCard" role="dialog" aria-label="How this works">
      {intro && <p className="question">Your emotions are taking in what you shared.</p>}
      <p className="guide-lead">
        {intro ? 'They will talk at an easy pace, and sometimes ask you something. You can reply or skip. Here is what you can do at any time:' : 'Here is what you can do at any time:'}
      </p>
      <ul className="guide-list">
        {ITEMS.map((it) => (
          <li key={it.label}>
            <span className={it.className} aria-hidden="true">{it.label}</span>
            <span>{it.text}</span>
          </li>
        ))}
      </ul>
      <div className="row">
        <button className={`btn btn-primary btn-small${intro ? ' btn-glow' : ''}`} data-action={intro ? 'start-listening' : 'close-guide'} onClick={onDone} autoFocus>
          {intro ? 'Start listening' : 'Got it'}
        </button>
      </div>
    </div>
  );
}
