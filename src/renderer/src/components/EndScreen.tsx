import type { Reflection } from '@shared/state';
import { DreamBackdrop, PixelHead } from './CoverScreen';
import { REFLECTION_QUESTIONS } from './ReflectionScreen';

export function EndScreen({ event, reflection, canDownload, onDownload, onRestart }: { event: string; reflection: Reflection | null; canDownload: boolean; onDownload: () => void; onRestart: () => void }) {
  return (
    <main data-component="EndScreen" className="paper-screen">
      <DreamBackdrop />
      <section className="paper" style={{ maxWidth: 760 }}>
        <header className="paper-head" style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <div style={{ width: 110, flex: 'none' }}><PixelHead /></div>
          <div>
            <h1>Thank you for stepping inside.</h1>
            <p>Your emotions offered a few ways of seeing what happened. What you take from them is yours.</p>
          </div>
        </header>
        <div className="paper-body">
          <div>
            <div className="eyebrow">What you wrote first</div>
            <blockquote className="quote">{event}</blockquote>
          </div>
          {reflection && REFLECTION_QUESTIONS.filter((q) => reflection[q.key].trim()).map((q) => (
            <div key={q.key}>
              <div className="eyebrow">{q.label}</div>
              <blockquote className="quote">{reflection[q.key]}</blockquote>
            </div>
          ))}
        </div>
        <footer className="paper-foot">
          {canDownload && <button className="btn" onClick={onDownload}>Download session log</button>}
          <span className="spacer" />
          <button className="btn btn-primary" data-action="restart" onClick={onRestart}>Start a new session</button>
        </footer>
      </section>
    </main>
  );
}
