import { useEffect, useState } from 'react';
import type { AppInfo } from '@shared/ipc';
import type { Session } from '@shared/state';

export interface ResearcherPanelProps {
  session: Session;
  onUpdateCondition: <K extends keyof Session>(key: K, value: Session[K]) => void;
  onExportLog: () => void;
}

export function ResearcherPanel({ session, onUpdateCondition, onExportLog }: ResearcherPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [info, setInfo] = useState<AppInfo | null>(null);
  
  useEffect(() => {
    if (isOpen) window.outsideIn.getAppInfo().then(setInfo);
  }, [isOpen]);
  
  return (
    <section data-component="ResearcherPanel" style={{ position: 'fixed', top: '10px', right: '10px', zIndex: 100 }}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        style={{ padding: '8px 12px', borderRadius: '6px', background: '#333', color: 'white', border: 'none', cursor: 'pointer', fontSize: '12px', float: 'right' }}
      >
        {isOpen ? 'Close Settings' : 'Researcher Mode'}
      </button>
      
      {isOpen && (
        <div style={{ clear: 'both', background: 'white', border: '1px solid var(--border-default)', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', marginTop: '40px', width: '300px' }}>
          <h3 style={{ marginTop: 0, fontSize: '16px' }}>Researcher Settings</h3>
          <p style={{ fontSize: '12px', color: '#666' }}>
            Definitions v{info?.definitionVersion ?? '…'} · weak claims: {info ? info.weakClaims.length : '…'}
          </p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input 
                type="checkbox" 
                checked={session.showEvidenceChips}
                onChange={(e) => onUpdateCondition('showEvidenceChips', e.target.checked)}
              />
              Show Evidence Chips
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input 
                type="checkbox" 
                checked={session.autoAdvance}
                onChange={(e) => onUpdateCondition('autoAdvance', e.target.checked)}
              />
              Auto Advance
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input 
                type="checkbox" 
                checked={session.personalizationEnabled}
                onChange={(e) => onUpdateCondition('personalizationEnabled', e.target.checked)}
              />
              Personalization Enabled
            </label>
            
            <button 
              onClick={onExportLog}
              style={{ marginTop: '10px', padding: '8px', borderRadius: '4px', background: '#e5e5ea', border: 'none', cursor: 'pointer' }}
            >
              Export Logs
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
