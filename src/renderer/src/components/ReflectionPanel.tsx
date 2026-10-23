import { useState } from 'react';
import type { EmotionId } from '@shared/emotion-definitions';
import type { Reflection } from '@shared/state';
import { DEFINITIONS_V1 } from '@shared/emotion-definitions';

type Step = 'viewpoint' | 'third_person' | 'keep_line';

export interface ReflectionPanelProps {
  viewpointSummary: Partial<Record<EmotionId, string>>;
  onComplete: (reflectionData: Reflection) => void;
}

export function ReflectionPanel({ viewpointSummary, onComplete }: ReflectionPanelProps) {
  const [step, setStep] = useState<Step>('viewpoint');
  const [thirdPersonSentence, setThirdPersonSentence] = useState('');
  const [keptLine, setKeptLine] = useState('');

  return (
    <div data-component="ReflectionPanel" data-step={step} style={{
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(255,255,255,0.95)', display: 'flex', flexDirection: 'column',
      justifyContent: 'center', alignItems: 'center', zIndex: 100
    }}>
      {/* Hidden button for smoke test to instantly finish */}
      <button style={{ display: 'none' }} onClick={() => onComplete({ thirdPersonSentence, keptLine })}>Smoke Test Skip</button>
      
      <div style={{
        background: 'white', padding: '30px', borderRadius: '12px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.1)', width: '500px', border: '1px solid var(--border-default)'
      }}>
        <h2>Step 6: Distancing Reflection</h2>
        
        {step === 'viewpoint' && (
          <div>
            <p><strong>Viewpoint Summary:</strong></p>
            <ul style={{ fontSize: '14px', color: '#555', marginBottom: '20px' }}>
              {Object.entries(viewpointSummary).map(([id, summary]) => (
                <li key={id}>{DEFINITIONS_V1[id as EmotionId].displayName}: {summary}</li>
              ))}
            </ul>
            <button 
              onClick={() => setStep('third_person')}
              style={{ padding: '10px 20px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer' }}
            >
              Next
            </button>
          </div>
        )}

        {step === 'third_person' && (
          <div>
            <p>Rewrite the event as a single sentence about yourself in the third person (use a name/role instead of "I"):</p>
            <input 
              type="text" 
              value={thirdPersonSentence}
              onChange={(e) => setThirdPersonSentence(e.target.value)}
              style={{ width: '100%', padding: '10px', marginBottom: '15px', boxSizing: 'border-box', border: '1px solid var(--border-default)', borderRadius: '6px' }}
            />
            <button 
              onClick={() => setStep('keep_line')}
              style={{ padding: '10px 20px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer' }}
            >
              Next
            </button>
          </div>
        )}

        {step === 'keep_line' && (
          <div>
            <p>Write one sentence about a viewpoint you want to take with you (optional):</p>
            <input 
              type="text" 
              value={keptLine}
              onChange={(e) => setKeptLine(e.target.value)}
              style={{ width: '100%', padding: '10px', marginBottom: '15px', boxSizing: 'border-box', border: '1px solid var(--border-default)', borderRadius: '6px' }}
            />
            <button 
              onClick={() => onComplete({ thirdPersonSentence, keptLine })}
              style={{ padding: '10px 20px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer' }}
            >
              Finish Round
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
