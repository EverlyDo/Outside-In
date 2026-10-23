import { DEFINITIONS_V1 } from '@shared/emotion-definitions';
import type { Utterance } from '@shared/state';

export interface DialogueLogProps {
  utterances: Utterance[];
  researcherMode: boolean; // shows evidence chips
  autoAdvance: boolean; // false shows the Next button
  onNextTick: () => void;
}

/** Stub. Reaction cards with folded evidence chips. */
export function DialogueLog({ utterances, autoAdvance, onNextTick }: DialogueLogProps) {
  return (
    <section data-component="DialogueLog">
      <p>DialogueLog (stub)</p>
      {utterances.map((u) => (
        <div key={u.id} className="card-top-line" data-emotion={u.speakerId}>
          <span className="dialogue-log-label" data-emotion={u.speakerId}>
            {u.speakerId === 'user' ? 'You' : DEFINITIONS_V1[u.speakerId].displayName}
          </span>
          <p>{u.text}</p>
        </div>
      ))}
      {!autoAdvance && <button data-action="next" onClick={onNextTick}>Next</button>}
    </section>
  );
}
