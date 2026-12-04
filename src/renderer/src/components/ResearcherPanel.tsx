import { useState } from 'react';
import type { AppInfo } from '@shared/ipc';
import type { Session } from '@shared/state';

export interface ResearcherPanelProps {
  info: AppInfo | null;
  session: Session | null;
  showReasons: boolean;
  onToggleReasons: (v: boolean) => void;
  onExportLog: () => void;
  /** Sit in the conversation top bar (panel drops down) instead of the bottom-right corner. */
  inline?: boolean;
}

/** Out of the participant's way: provider, prompt version, conditions, director notes, log export. */
export function ResearcherPanel({ info, session, showReasons, onToggleReasons, onExportLog, inline = false }: ResearcherPanelProps) {
  const [open, setOpen] = useState(false);
  return (
    <section data-component="ResearcherPanel" className={`researcher${inline ? ' inline' : ''}`}>
      {open && (
        <div className="panel">
          <strong>Session info</strong>
          <dl>
            <dt>Provider</dt>
            <dd>{info ? `${info.provider} · ${info.model}` : '…'}</dd>
            <dt>Prompts</dt>
            <dd>v{info?.promptVersion ?? '…'}</dd>
            <dt>Consent</dt>
            <dd>{session ? (session.researchConsent ? 'logging on' : 'not saved') : '—'}</dd>
            {info?.conditions && (
              <>
                <dt>Start</dt>
                <dd>≤{info.conditions.maxInitialActive} active, first question after {info.conditions.firstQuestionAfter}</dd>
                <dt>Reflect</dt>
                <dd>offered after {info.conditions.suggestReflectionAfter} lines</dd>
              </>
            )}
            {info?.providerNote && (
              <>
                <dt>Note</dt>
                <dd>{info.providerNote}</dd>
              </>
            )}
          </dl>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={showReasons} onChange={(e) => onToggleReasons(e.target.checked)} />
            Show director reasons in the history
          </label>
          <button className="btn btn-small" disabled={!session?.researchConsent} onClick={onExportLog}>Export log (.jsonl)</button>
        </div>
      )}
      <button className="btn btn-small" style={{ opacity: 0.75 }} onClick={() => setOpen(!open)}>{open ? 'Close' : 'Session info'}</button>
    </section>
  );
}
