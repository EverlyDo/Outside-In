import { useEffect, useState } from 'react';
import type { AppInfo } from '@shared/ipc';
import { DEFAULT_CONDITIONS } from '@shared/state';
import { useStore } from '../state/store';

/** Stub. Condition settings, evidence chip details and export. */
export function ResearcherPanel() {
  const { state } = useStore();
  const [info, setInfo] = useState<AppInfo | null>(null);
  useEffect(() => {
    window.outsideIn.getAppInfo().then(setInfo);
  }, []);
  const conditions = state.session?.conditions ?? DEFAULT_CONDITIONS;
  return (
    <section data-component="ResearcherPanel">
      <p>ResearcherPanel (stub)</p>
      <p>Definitions v{info?.definitionVersion ?? '…'} · weak claims: {info ? info.weakClaims.length : '…'}</p>
      <pre>{JSON.stringify(conditions, null, 2)}</pre>
    </section>
  );
}
