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
      <ul>
        {utterances.map((u) => (
          <li key={u.id}>{u.text}</li>
        ))}
      </ul>
      {!autoAdvance && <button onClick={onNextTick}>Next</button>}
    </section>
  );
}
