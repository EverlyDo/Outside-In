import { useEffect, useState } from 'react';
import type { AppInfo } from '@shared/ipc';
import type { Conditions, Session } from '@shared/state';

export interface ResearcherPanelProps {
  session: Session | null;
  onUpdateCondition: <K extends keyof Conditions>(key: K, value: Conditions[K]) => void;
  onExportLog: () => void;
}

/** Stub. Condition settings, evidence chip details and export. */
export function ResearcherPanel({ session }: ResearcherPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [info, setInfo] = useState<AppInfo | null>(null);
  useEffect(() => {
    if (isOpen) window.outsideIn.getAppInfo().then(setInfo);
  }, [isOpen]);
  return (
    <section data-component="ResearcherPanel">
      <button onClick={() => setIsOpen(!isOpen)}>Researcher</button>
      {isOpen && (
        <>
          <p>ResearcherPanel (stub)</p>
          <p>Definitions v{info?.definitionVersion ?? '…'} · weak claims: {info ? info.weakClaims.length : '…'}</p>
          <pre>{JSON.stringify(session?.conditions ?? null, null, 2)}</pre>
        </>
      )}
    </section>
  );
}
