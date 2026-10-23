import { DEFINITIONS_V1 } from '@shared/emotion-definitions';
import type { Utterance } from '@shared/state';

export interface DialogueLogProps {
  utterances: Utterance[];
  researcherMode: boolean; // shows evidence chips
  autoAdvance: boolean; // false shows the Next button
  onNextTick: () => void;
}

export function DialogueLog({ utterances, autoAdvance, onNextTick, researcherMode }: DialogueLogProps) {
  return (
    <section data-component="DialogueLog" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, overflowY: 'auto', paddingRight: '10px' }}>
        {utterances.length === 0 ? (
           <div style={{ textAlign: 'center', color: '#888', fontSize: '12px', marginTop: '50%' }}>Waiting for event...</div>
        ) : (
          utterances.map((u) => (
            <div 
              key={u.id} 
              className="card-top-line" 
              data-emotion={u.speakerId}
              style={{ marginBottom: '10px', padding: '12px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span className="dialogue-log-label" data-emotion={u.speakerId}>
                  {u.speakerId === 'user' ? 'You' : DEFINITIONS_V1[u.speakerId]?.displayName}
                </span>
                {researcherMode && u.definitionItem && (
                  <span style={{ fontSize: '10px', background: '#eee', padding: '2px 6px', borderRadius: '4px' }}>
                    Item: {u.definitionItem}
                  </span>
                )}
              </div>
              <p style={{ margin: 0, fontSize: '14px' }}>{u.text}</p>
            </div>
          ))
        )}
      </div>
      {!autoAdvance && utterances.length > 0 && (
        <button 
          data-action="next" 
          onClick={onNextTick}
          style={{ width: '100%', padding: '10px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer', marginTop: '10px' }}
        >
          Next Reaction
        </button>
      )}
    </section>
  );
}
