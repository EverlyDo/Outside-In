import { useStore } from '../state/store';

/** Stub. Reaction cards with folded evidence chips. */
export function DialogueLog() {
  const { state } = useStore();
  return (
    <section data-component="DialogueLog">
      <p>DialogueLog (stub)</p>
      <ul>
        {state.log.map((u) => (
          <li key={u.id}>{u.text}</li>
        ))}
      </ul>
    </section>
  );
}
